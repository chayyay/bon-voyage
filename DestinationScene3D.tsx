import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Props = { country: string; onSelect: (index: number) => void };

const palettes: Record<string, { ground: string; hill: string; water: string; names: string[] }> = {
  Japan: { ground: "#d9cfae", hill: "#a9bfa0", water: "#8fc8d2", names: ["Mount Fuji", "Kyoto Pagoda", "Tokyo"] },
  Indonesia: { ground: "#d9c99d", hill: "#7fa77b", water: "#75c5c6", names: ["Borobudur", "Bali Temple", "Mount Bromo"] },
  France: { ground: "#d9d1b4", hill: "#a8bd98", water: "#8fc6d0", names: ["Eiffel Tower", "Provence", "The Alps"] },
  Italy: { ground: "#dfd1ad", hill: "#a6bc91", water: "#83c4c9", names: ["Colosseum", "Venice", "Tuscan Hills"] },
  Greece: { ground: "#e5d7b7", hill: "#b6c6a0", water: "#78c4d2", names: ["Acropolis", "Santorini", "Aegean Sea"] },
};

function mat(color: string, roughness = 0.9) { return new THREE.MeshStandardMaterial({ color, roughness }); }
function addBox(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: string, rot = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); mesh.position.set(x, y + h / 2, z); mesh.rotation.y = rot; mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function addCone(parent: THREE.Group, x: number, y: number, z: number, r: number, h: number, color: string, segments = 7) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, segments), mat(color)); mesh.position.set(x, y + h / 2, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function addCylinder(parent: THREE.Group, x: number, y: number, z: number, rt: number, rb: number, h: number, color: string, segments = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), mat(color)); mesh.position.set(x, y + h / 2, z); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function addTree(parent: THREE.Group, x: number, z: number, green: string, scale = 1) {
  addCylinder(parent, x, 0, z, .045 * scale, .07 * scale, .32 * scale, "#94775a", 6);
  addCone(parent, x, .22 * scale, z, .23 * scale, .55 * scale, green, 7);
  addCone(parent, x, .48 * scale, z, .17 * scale, .45 * scale, green, 7);
}
function addPagoda(parent: THREE.Group, x: number, z: number) {
  const roof = "#647b78", wall = "#f1dfbd";
  for (let i = 0; i < 4; i++) {
    const y = i * .38; const width = 1.05 - i * .17;
    addBox(parent, x, y, z, width * .62, .28, width * .62, wall);
    const r = new THREE.Mesh(new THREE.ConeGeometry(width * .78, .24, 4), mat(roof)); r.position.set(x, y + .39, z); r.rotation.y = Math.PI / 4; r.scale.set(1, .45, 1); r.castShadow = true; parent.add(r);
  }
  addCylinder(parent, x, 1.55, z, .025, .035, .42, "#b88c54", 6);
}
function addEiffel(parent: THREE.Group, x: number, z: number) {
  const iron = mat("#687b7b");
  const baseY = .02, topY = 2.25;
  const legs = [[-.48, -.38], [.48, -.38], [-.48, .38], [.48, .38]];
  legs.forEach(([dx, dz]) => {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.035, .07, 2.15, 5), iron);
    beam.position.set(x + dx * .45, 1.08, z + dz * .45); beam.rotation.z = dx < 0 ? -.22 : .22; beam.castShadow = true; parent.add(beam);
  });
  addBox(parent, x, .62, z, .86, .08, .72, "#687b7b"); addBox(parent, x, 1.38, z, .48, .07, .42, "#687b7b");
  addCylinder(parent, x, 1.72, z, .025, .055, .55, "#687b7b", 5); addCone(parent, x, 2.2, z, .055, .2, "#687b7b", 5);
  // Cross braces make the silhouette read as a lattice tower.
  for (let side = -1; side <= 1; side += 2) { const brace = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1.05, 4), iron); brace.position.set(x + side * .22, .85, z); brace.rotation.z = side * -.48; parent.add(brace); }
  void baseY; void topY;
}
function addTemple(parent: THREE.Group, x: number, z: number) {
  for (let i = 0; i < 4; i++) addBox(parent, x, i * .22, z, 1.1 - i * .15, .22, .9 - i * .12, i % 2 ? "#c9a879" : "#b98f60");
  addBox(parent, x, .9, z, .55, .2, .5, "#d8bd8c");
}
function addVolcano(parent: THREE.Group, x: number, z: number, color = "#8b947c") {
  addCone(parent, x, 0, z, .95, 1.65, color, 8);
  const crater = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, .08, 8), mat("#665e53")); crater.position.set(x, 1.57, z); parent.add(crater);
  addCone(parent, x - .02, 1.35, z, .25, .2, "#e8e1d2", 8);
}
function addColosseum(parent: THREE.Group, x: number, z: number) {
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(.78, .85, .65, 12, 1, true), mat("#c9a879")); shell.position.set(x, .35, z); shell.castShadow = true; parent.add(shell);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(.46, .52, .67, 12), mat("#9c805f")); inner.position.set(x, .35, z); parent.add(inner);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; addBox(parent, x + Math.cos(a) * .77, .1, z + Math.sin(a) * .77, .12, .28, .12, "#ead6b2"); }
}
function addSantorini(parent: THREE.Group, x: number, z: number) {
  addBox(parent, x, 0, z, .75, .8, .62, "#fff8e8"); addBox(parent, x + .42, 0, z - .15, .52, .55, .5, "#f7ead1");
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#6b9fb3")); dome.position.set(x, .8, z); parent.add(dome);
  addBox(parent, x + .1, .45, z + .32, .13, .7, .08, "#8db5c0");
}

export default function DestinationScene3D({ country, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    if (!host.current) return;
    const el = host.current;
    const palette = palettes[country] || { ground: "#d9d1b4", hill: "#a8bd98", water: "#8fc6d0", names: ["Old Town", "Landmark", "Landscape"] };
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#dcecf0");
    const camera = new THREE.PerspectiveCamera(34, el.clientWidth / el.clientHeight, .1, 100); camera.position.set(7, 7, 9); camera.lookAt(0, .5, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(el.clientWidth, el.clientHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; el.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight("#fff8e9", "#82958d", 2)); const sun = new THREE.DirectionalLight("#fff1d5", 3); sun.position.set(-5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);
    const world = new THREE.Group(); scene.add(world);
    // Floating square island with softened, layered terrain.
    const base = new THREE.Mesh(new THREE.BoxGeometry(8, .48, 6.4), mat("#b9aa8e")); base.position.y = -.25; base.receiveShadow = true; base.castShadow = true; world.add(base);
    const land = new THREE.Mesh(new THREE.BoxGeometry(7.85, .18, 6.25), mat(palette.ground)); land.position.y = .04; land.receiveShadow = true; world.add(land);
    // River / sea inlet, winding across the miniature.
    const water = new THREE.Mesh(new THREE.BoxGeometry(1.25, .035, 6.2), mat(palette.water, .35)); water.position.set(-2.55, .145, 0); water.rotation.y = -.22; world.add(water);
    // rolling green hills
    [[-2, -1.7, 1.4], [2.7, -1.7, 1.1], [2.5, 1.8, 1.25], [-1.6, 2, 1.0]].forEach(([x,z,s]) => { const hill = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), mat(palette.hill)); hill.scale.y = .38; hill.position.set(x, .18, z); hill.castShadow = true; hill.receiveShadow = true; world.add(hill); });
    for (let i = 0; i < 22; i++) { const x = -3.35 + (i % 8) * .9; const z = -2.55 + Math.floor(i / 8) * 1.65; if (Math.abs(x + 2.55) < .6) continue; addTree(world, x, z, i % 3 === 0 ? "#6e9877" : "#8eaa79", .7 + (i % 3) * .12); }
    // A little bridge across the inlet.
    addBox(world, -2.55, .28, -.7, 1.65, .11, .34, "#d8bd91");
    // Country-specific signature landmarks, all built as actual 3D geometry.
    if (country === "Japan") { addVolcano(world, -1.35, -1.2, "#87958d"); addPagoda(world, .9, .65); for (let i=0;i<5;i++) addBox(world, 2.25+(i%2)*.48, 0, -.9+Math.floor(i/2)*.48, .36, .45+(i%3)*.25, .36, "#d5c4ad"); }
    else if (country === "Indonesia") { addTemple(world, -.8, .25); addVolcano(world, 1.7, -1.25, "#7c9278"); for (let i=0;i<4;i++) { addCylinder(world, 2.35+i*.35, 0, 1.45+(i%2)*.25, .025,.05,.7,"#8c6848",6); addCone(world, 2.35+i*.35, .5, 1.45+(i%2)*.25, .35,.5,"#3f8d68",7); } }
    else if (country === "France") { addEiffel(world, -.8, -.25); for (let i=0;i<5;i++) { const x=1.1+(i%3)*.48, z=.65+Math.floor(i/3)*.55; addBox(world,x,0,z,.42,.4+(i%2)*.2,.42,"#e7d1b0"); addCone(world,x,.38+(i%2)*.2,z,.3,.22,"#b97865",4); } addVolcano(world, 2.4, -1.7, "#a7b1a3"); }
    else if (country === "Italy") { addColosseum(world, -.85, -.25); for (let i=0;i<5;i++) addBox(world, 1.25+(i%3)*.45,0,.55+Math.floor(i/3)*.5,.38,.45+(i%2)*.2,.38,"#e5cba5"); }
    else if (country === "Greece") { addBox(world,-.8,0,-.3,1.1,.65,.85,"#e9e1cf"); for(let i=0;i<5;i++) addCylinder(world,-1.2+i*.2,.12,-.3,.055,.07,.55,"#f8f0df",8); addSantorini(world,1.2,.5); }
    else { addBox(world, -.8, 0, -.2, 1.1, .9, .9, "#e8d4b3"); addCone(world, 1.5, 0, .7, .85, 1.35, "#9eaa8a"); }
    // Tiny roads and paths
    const path = new THREE.Mesh(new THREE.BoxGeometry(5.7,.025,.12), mat("#f4e7ca")); path.position.set(.1,.16,1.9); path.rotation.y=-.18; world.add(path);
    world.rotation.y = -.28; world.rotation.x = -.035;
    let down = false, lastX = 0, lastY = 0;
    const pointerDown = (e: PointerEvent) => { down=true; lastX=e.clientX; lastY=e.clientY; renderer.domElement.setPointerCapture(e.pointerId); };
    const pointerMove = (e: PointerEvent) => { if(!down)return; world.rotation.y += (e.clientX-lastX)*.008; world.rotation.x = THREE.MathUtils.clamp(world.rotation.x+(e.clientY-lastY)*.004,-.25,.18); lastX=e.clientX; lastY=e.clientY; };
    const pointerUp = () => { down=false; };
    renderer.domElement.addEventListener("pointerdown",pointerDown); renderer.domElement.addEventListener("pointermove",pointerMove); renderer.domElement.addEventListener("pointerup",pointerUp); renderer.domElement.addEventListener("pointercancel",pointerUp);
    let frame = 0; const animate = () => { frame=requestAnimationFrame(animate); if(!down) world.rotation.y += .00045; renderer.render(scene,camera); }; animate();
    const resize = new ResizeObserver(() => { if(!el.clientWidth)return; camera.aspect=el.clientWidth/el.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(el.clientWidth,el.clientHeight); }); resize.observe(el);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); renderer.domElement.removeEventListener("pointerdown",pointerDown); renderer.domElement.removeEventListener("pointermove",pointerMove); renderer.domElement.removeEventListener("pointerup",pointerUp); renderer.domElement.removeEventListener("pointercancel",pointerUp); renderer.dispose(); scene.traverse(o=>{ if(o instanceof THREE.Mesh){o.geometry.dispose(); const m=o.material; if(Array.isArray(m))m.forEach(x=>x.dispose()); else m.dispose();}}); if(el.contains(renderer.domElement))el.removeChild(renderer.domElement); };
  }, [country]);
  const names = (palettes[country]?.names || ["Old Town", "Landmark", "Landscape"]);
  return <div className="destination-scene-wrap">
    <div ref={host} className="destination-scene-canvas" aria-label={`${country} interactive 3D miniature diorama`} />
    <div className="scene-labels">{names.map((name, i)=><button key={name} className={active===i?"selected":""} onClick={()=>{setActive(i);onSelect(i);}}>{String(i+1).padStart(2,"0")} · {name}</button>)}</div>
    <span className="scene-hint">Drag to rotate the miniature</span>
  </div>;
}
