'use strict';
/* Fighter: stickman vẽ bằng Canvas, khớp nối forward-kinematics.
   Góc đo từ hướng "thẳng xuống", dương = về phía trước (hướng mặt). */
const POSE_KEYS = ['lean', 'thighF', 'shinF', 'thighB', 'shinB', 'armF', 'foreF', 'armB', 'foreB'];
const POSES = {
  idle: { lean: 0.10, thighF: 0.40, shinF: 0.05, thighB: -0.45, shinB: -0.10, armF: 0.55, foreF: 2.55, armB: 0.35, foreB: 2.75 }
};
class Fighter {
  constructor(o) {
    this.name = o.name; this.color = o.color; this.trunks = o.trunks; this.facing = o.facing;
    this.x = o.x; this.floorY = o.floorY;
    this.L = { thigh: 46, shin: 46, torso: 62, upper: 30, fore: 30, head: 14 };
    this.pose = {}; this.vel = {};
    for (const k of POSE_KEYS) { this.pose[k] = POSES.idle[k]; this.vel[k] = 0; }
    this.t = Math.random() * 6;
  }
  target(t) { // pose đích; breathing procedural
    const b = Math.sin(t * 2.4), p = Object.assign({}, POSES.idle);
    p.lean += b * 0.015; p.thighF += b * 0.03; p.thighB -= b * 0.03;
    p.armF += Math.sin(t * 2.4 + 0.6) * 0.05; p.foreF += Math.sin(t * 2.4 + 0.9) * 0.06;
    p.armB += Math.sin(t * 2.4 + 0.3) * 0.04; p.foreB += Math.sin(t * 2.4 + 0.7) * 0.05;
    return p;
  }
  update(dt, opp) {
    this.t += dt;
    this.facing = opp.x >= this.x ? 1 : -1;
    const tg = this.target(this.t), k = 120, c = 22; // lò xo giảm chấn: quán tính tự nhiên
    for (const key of POSE_KEYS) {
      this.vel[key] += ((tg[key] - this.pose[key]) * k - this.vel[key] * c) * dt;
      this.pose[key] += this.vel[key] * dt;
    }
  }
  joints() {
    const P = this.pose, L = this.L, f = this.facing;
    const lim = (a, l) => [Math.sin(a) * l * f, Math.cos(a) * l];
    const legH = (th, sh) => L.thigh * Math.cos(th) + L.shin * Math.cos(sh);
    const hip = { x: this.x, y: this.floorY - Math.max(legH(P.thighF, P.shinF), legH(P.thighB, P.shinB)) };
    const add = (p, v) => ({ x: p.x + v[0], y: p.y + v[1] });
    const kneeF = add(hip, lim(P.thighF, L.thigh)), footF = add(kneeF, lim(P.shinF, L.shin));
    const kneeB = add(hip, lim(P.thighB, L.thigh)), footB = add(kneeB, lim(P.shinB, L.shin));
    const neck = add(hip, [Math.sin(P.lean) * L.torso * f, -Math.cos(P.lean) * L.torso]);
    const head = { x: neck.x + Math.sin(P.lean) * 14 * f, y: neck.y - 14 - 4 };
    const elbowF = add(neck, lim(P.armF, L.upper)), handF = add(elbowF, lim(P.foreF, L.fore));
    const elbowB = add(neck, lim(P.armB, L.upper)), handB = add(elbowB, lim(P.foreB, L.fore));
    return { hip, kneeF, footF, kneeB, footB, neck, head, elbowF, handF, elbowB, handB };
  }
  render(ctx) {
    const j = this.joints(), line = (a, b, w, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // bóng
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(this.x, this.floorY + 4, 46, 9, 0, 0, 7); ctx.fill();
    const dark = this.color.dark, main = this.color.main;
    // tay + chân sau (tối hơn)
    line(j.neck, j.elbowB, 7, dark); line(j.elbowB, j.handB, 7, dark);
    line(j.hip, j.kneeB, 8, dark); line(j.kneeB, j.footB, 8, dark);
    // thân
    line(j.hip, j.neck, 10, main);
    // quần đấu
    line(j.hip, { x: j.hip.x + (j.kneeF.x - j.hip.x) * 0.35, y: j.hip.y + (j.kneeF.y - j.hip.y) * 0.35 }, 14, this.trunks);
    line(j.hip, { x: j.hip.x + (j.kneeB.x - j.hip.x) * 0.35, y: j.hip.y + (j.kneeB.y - j.hip.y) * 0.35 }, 14, this.trunks);
    // chân + tay trước
    line(j.hip, j.kneeF, 8, main); line(j.kneeF, j.footF, 8, main);
    line(j.neck, j.elbowF, 7, main); line(j.elbowF, j.handF, 7, main);
    // khớp
    ctx.fillStyle = main; for (const p of [j.kneeF, j.elbowF]) { ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 7); ctx.fill(); }
    // găng
    for (const [h, col] of [[j.handB, dark], [j.handF, main]]) {
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(h.x, h.y, 8.5, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(h.x - this.facing, h.y, 6, 0, 7); ctx.fill();
    }
    // đầu
    ctx.fillStyle = '#e9e9ee'; ctx.beginPath(); ctx.arc(j.head.x, j.head.y, this.L.head, 0, 7); ctx.fill();
    ctx.strokeStyle = main; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(j.head.x + 6 * this.facing, j.head.y - 2, 2, 0, 7); ctx.fill();
    // tên
    ctx.fillStyle = main; ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(this.name, this.x, j.head.y - 30);
    ctx.restore();
  }
}
