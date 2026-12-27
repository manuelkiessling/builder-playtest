import { precisionMesh } from "./precision.js";
import * as T from "three";
import { dirs } from "../core/index.js";
import { V, rollWheel } from "./art.js";

// Renderer-owned handles for a single build. Slot order is part of the frame
// contract, mesh hierarchy and asset names are private to this implementation.
export function machineView(root, blocks, mode, initial, skin) {
  const field = mode === "field";
  const disposables = [];
  const occupied = new Set(blocks.map((b) => b.pos.join(",")));
  const nodes = blocks.map(({ id, pos, dir }, i) => {
    const o = blocks[i].m
      ? precisionMesh(blocks[i], skin, disposables)
      : skin.module3(id);
    root.add(o);
    o.position.set(...pos);
    o.position.y += field ? 0.5 : (skin.mountHeight ?? 0.54);
    o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dirs[dir ?? 0]));
    if (dir === 2) o.rotation.set(0, Math.PI, 0);
    if (skin.attach && !blocks[i].m) {
      const inverse = o.quaternion.clone().invert();
      for (const d of dirs) {
        if (occupied.has(d.map((v, k) => pos[k] + v).join(",")))
          skin.attach(o, V(...d).applyQuaternion(inverse));
      }
    }
    const spec = initial.modules[i];
    const contact = (blocks[i].m ? spec.kind === "wheel" : pos[1] === 0)
      ? skin.contact?.(o, spec.kind)
      : null;
    let light, jet;
    if (mode !== "build" && (field || !spec.blocked)) {
      if (spec.kind === "lamp") {
        if (field) {
          light = new T.SpotLight(0xffdf8d, 0, 24, 0.52, 0.45, 1.2);
          light.position.z = 0.52;
          light.target.position.z = 10;
          o.add(light, light.target);
        } else {
          light = new T.PointLight(0xffdd85, 12 * spec.output, 6);
          light.position.z = 0.8;
          o.add(light);
        }
        disposables.push(light);
      }
      if (spec.kind === "jet") {
        jet = new T.Mesh(
          new T.ConeGeometry(0.26, 1.4, field ? 8 : 10),
          new T.MeshBasicMaterial({
            color: skin.exhaust ?? (field ? 0x4fe9ff : 0x55eeff),
            transparent: true,
            opacity: 0.8,
          }),
        );
        jet.name = "exhaust";
        jet.rotation.x = -Math.PI / 2;
        jet.position.z = -1.05;
        o.add(jet);
        disposables.push(jet.geometry, jet.material);
      }
    }
    return {
      o,
      light,
      jet,
      contact,
      baseY: o.position.y,
      ...Object.fromEntries(
        ["output", "opposite", "pinion", "coil", "piston", "padA", "padB"].map(
          (name) => [name, o.getObjectByName(name)],
        ),
      ),
      spindle: o.getObjectByName("spindle"),
      knuckle: o.getObjectByName("knuckle"),
      hinge: o.getObjectByName("hinge"),
      rotor: o.getObjectByName("rotor"),
    };
  });
  function present(motion, supply, dt, ground = 0) {
    const s = motion;
    nodes.forEach(({ o, light, jet, contact, rotor }, i) => {
      const { output, kind, angle = 0, spin, omega } = supply.modules[i];
      if (kind === "wheel") {
        o.rotation.set(0, (blocks[i].dir * Math.PI) / 2 + angle, 0);
        if (spin !== undefined)
          o.getObjectByName("axle").rotation.x += spin * dt;
      }
      const drive = nodes[i];
      const { extension = 0, rpmPorts, drive: command } = supply.modules[i];
      if (kind === "wheel") o.position.y = drive.baseY - extension;
      if (drive.coil) {
        const travel = extension / o.scale.y;
        drive.coil.scale.y = 1 + travel / 0.68;
        drive.piston.position.y = -travel;
      }
      if (drive.padA) {
        drive.padA.position.x = 0.1 - 0.025 * (command || 0);
        drive.padB.position.x = -drive.padA.position.x;
      }
      if (rpmPorts && drive.opposite) {
        const scale = ((dt * Math.PI) / 30) * (blocks[i].dir >= 2 ? -1 : 1);
        drive.output.rotation.x += rpmPorts[0] * scale;
        drive.opposite.rotation.x += rpmPorts[1] * scale;
        if (drive.pinion)
          drive.pinion.rotation.z -=
            rpmPorts[2] * scale * (blocks[i].dir % 2 ? -1 : 1);
      }
      if (drive.spindle)
        drive.spindle.rotation.x +=
          (omega ?? 0) * dt * (blocks[i].dir >= 2 ? -1 : 1);
      if (drive.knuckle) drive.knuckle.rotation.y = angle;
      if (drive.hinge) drive.hinge.rotation.x = -angle;

      if (
        kind === "wheel" &&
        spin === undefined &&
        blocks[i].pos[1] === 0 &&
        s.y <= (field ? 0 : 0.01)
      ) {
        rollWheel(
          o,
          s.x - root.position.x,
          s.z - root.position.z,
          root.rotation.y,
          s.angle,
        );
      }
      if (contact) contact.visible = s.y <= 0.01;
      skin.animate?.(o, s.t, output);
      if (rotor) {
        if (field) rotor.rotation.y += output * dt * 21;
        else rotor.rotation.y = s.t * 20 * output;
      }
      if (field && light) light.intensity = output * 110;
      if (jet) {
        if (field) jet.visible = output > 0;
        else jet.scale.y = output * (0.8 + 0.2 * Math.sin(s.t * 50));
      }
    });
    const [dx, dy, dz] = s.offset ?? [0, 0, 0];
    root.position.set(s.x + dx, ground + s.y + dy + (s.ride || 0), s.z + dz);
    root.rotation.set(
      -(s.pitch ?? 0) - (s.tiltZ || 0),
      s.angle,
      (s.roll ?? 0) + (s.tiltX || 0),
      "YXZ",
    );
  }
  function snap(index, invalidate) {
    const o = nodes[index].o,
      start = performance.now(),
      scale = o.scale.clone();
    o.userData.mountY = o.position.y;
    function animate(t) {
      const p = Math.min(1, (t - start) / 210);
      if (blocks[index].m)
        o.scale.copy(scale).multiplyScalar(1 - 0.18 * (1 - p));
      else if (skin.snap) skin.snap(o, p);
      else o.scale.setScalar(1 - 0.42 * Math.cos(p * 4.71) * (1 - p));
      invalidate();
      if (p < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }
  return {
    present,
    snap,
    node: (i) => nodes[i].o,
    indexOf: (obj) => nodes.findIndex((n) => n.o === obj),
    dispose() {
      for (const item of disposables) item.dispose();
      for (const n of nodes) n.o.removeFromParent();
    },
  };
}
