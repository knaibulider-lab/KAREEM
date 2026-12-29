import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox, ContactShadows } from "@react-three/drei";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Group } from "three";
import { Pause, Play, RotateCcw, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import upvc from "@/assets/upvc.jpg";

type Palette = { frame: string; metal: string; glass: string; light: string; fill: string };

function Profile({ width, height, depth, colour }: { width: number; height: number; depth: number; colour: string }) {
  return <RoundedBox args={[width, height, depth]} radius={0.025} smoothness={2} castShadow>
    <meshStandardMaterial color={colour} roughness={0.27} metalness={0.18} />
  </RoundedBox>;
}

function Frame({ width, height, colour }: { width: number; height: number; colour: string }) {
  return <>
    {[-1, 1].map(sign => <group key={sign}>
      <group position={[sign * (width / 2 - 0.07), 0, 0]}><Profile width={0.14} height={height} depth={0.18} colour={colour} /></group>
      <group position={[0, sign * (height / 2 - 0.07), 0]}><Profile width={width - 0.28} height={0.14} depth={0.18} colour={colour} /></group>
    </group>)}
  </>;
}

function WindowModel({ palette, dark, open, playing, angle, reduced }: { palette: Palette; dark: boolean; open: boolean; playing: boolean; angle: number; reduced: boolean }) {
  const model = useRef<Group>(null);
  const sash = useRef<Group>(null);
  const elapsed = useRef(0);
  const colour = dark ? palette.metal : palette.frame;
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (playing && !reduced) elapsed.current += dt;
    if (model.current) {
      const target = angle + (playing && !reduced ? Math.sin(elapsed.current * 0.35) * 0.13 : 0);
      model.current.rotation.y = reduced ? target : model.current.rotation.y + (target - model.current.rotation.y) * (1 - Math.exp(-5 * dt));
    }
    if (sash.current) {
      const target = open ? 0.94 : 0;
      sash.current.position.x = reduced ? target : sash.current.position.x + (target - sash.current.position.x) * (1 - Math.exp(-5 * dt));
    }
  });
  return <group ref={model} position={[0, 0.12, 0]} rotation={[0, -0.28, 0]}>
    <Frame width={3.5} height={2.65} colour={colour} />
    {[-1, 1].map(sign => <group key={sign} position={[0, sign * 1.14, 0.1]}><Profile width={3.23} height={0.025} depth={0.08} colour={palette.metal} /></group>)}
    {[0, 1].map(i => <group key={i} ref={i === 0 ? sash : null}>
      <group position={[i === 0 ? -0.77 : 0.77, 0, i === 0 ? 0.15 : -0.035]}>
        <Frame width={1.62} height={2.35} colour={colour} />
        <mesh><boxGeometry args={[1.37, 2.09, 0.025]} /><meshPhysicalMaterial color={palette.glass} metalness={0.08} roughness={0.08} transparent opacity={0.38} clearcoat={1} side={2} /></mesh>
        <group position={[i === 0 ? 0.64 : -0.64, 0, 0.13]}>
          <Profile width={0.055} height={0.31} depth={0.08} colour={palette.metal} />
        </group>
      </group>
    </group>)}
  </group>;
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <img src={upvc} alt="White uPVC window design" className="h-full w-full object-cover" /> : this.props.children; }
}

export default function WindowShowcase() {
  const [palette, setPalette] = useState<Palette>();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [angle, setAngle] = useState(-0.28);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const token = (name: string) => styles.getPropertyValue(`--scene-${name}`).trim();
    setPalette({ frame: token("frame"), metal: token("metal"), glass: token("glass"), light: token("light"), fill: token("fill") });
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReduced(media.matches); if (media.matches) setPlaying(false); };
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return <div>
    <div className="window-stage relative" role="img" aria-label={`${dark ? "Graphite" : "White"} sliding window, ${open ? "open" : "closed"}, interactive 3D illustration`}>
      {palette && <SceneBoundary><Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.6, 6.5], fov: 36 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 6, 5]} intensity={2.5} />
        <Environment resolution={128}>
          <Lightformer color={palette.light} intensity={4} position={[0, 4, 3]} scale={[5, 5, 1]} />
          <Lightformer color={palette.fill} intensity={2} position={[-4, 1, 2]} rotation-y={Math.PI / 2} scale={[4, 5, 1]} />
          <Lightformer color={palette.light} intensity={3} position={[4, 0, 1]} rotation-y={-Math.PI / 2} scale={[1, 4, 1]} />
        </Environment>
        <WindowModel palette={palette} dark={dark} open={open} playing={playing} angle={angle} reduced={reduced} />
        <ContactShadows position={[0, -1.35, 0]} opacity={0.3} scale={9} blur={2.5} far={4} resolution={256} color={palette.metal} />
      </Canvas></SceneBoundary>}
      <div className="absolute bottom-4 right-5 flex gap-1">
        <Button variant="outline" size="icon" aria-label="Rotate window left" title="Rotate left" onClick={() => setAngle(a => a - 0.3)}><ArrowLeft /></Button>
        <Button variant="outline" size="icon" aria-label="Rotate window right" title="Rotate right" onClick={() => setAngle(a => a + 0.3)}><ArrowRight /></Button>
        <Button variant="outline" size="icon" aria-label={playing ? "Pause rotation" : "Play rotation"} title={playing ? "Pause rotation" : "Play rotation"} disabled={reduced} onClick={() => setPlaying(p => !p)}>{playing ? <Pause /> : <Play />}</Button>
        <Button variant="outline" size="icon" aria-label="Reset window view" title="Reset view" onClick={() => { setAngle(-0.28); setOpen(false); setDark(false); }}><RotateCcw /></Button>
      </div>
    </div>
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 border-t border-primary/15 px-5 py-5">
      <div className="flex items-center gap-3"><span className="text-sm text-muted-foreground">Frame finish</span>
        <Button variant="outline" size="icon" aria-label="White frame" title="White frame" aria-pressed={!dark} className={!dark ? "ring-2 ring-primary ring-offset-2 ring-offset-showroom" : ""} onClick={() => setDark(false)}><span className="h-5 w-5 rounded-full border bg-card" /></Button>
        <Button variant="outline" size="icon" aria-label="Graphite frame" title="Graphite frame" aria-pressed={dark} className={dark ? "ring-2 ring-primary ring-offset-2 ring-offset-showroom" : ""} onClick={() => setDark(true)}><span className="h-5 w-5 rounded-full bg-ink" /></Button>
      </div>
      <Button variant="outline" className="border-primary/25 bg-transparent" aria-pressed={open} onClick={() => setOpen(p => !p)}>{open ? "Close window" : "Open window"}<ArrowRight /></Button>
    </div>
  </div>;
}