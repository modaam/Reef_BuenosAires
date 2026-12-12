// OWNER: 3D engineer.
/**
 * The 3D module of Reef, as plain React components that fill their parent element:
 *
 *   <RobotStage robotId="A2" />                          the twin viewer (Robot page, Test Lab)
 *   <RobotStage robotId="LAB:A2:test" ghostRobotId="LAB:A2:base" />   lab copy over its blue baseline
 *   <RobotThumb robotId="A2" />                          small live picture for cards and lists
 *   preloadScene()                                        start loading meshes and warming the renderer
 *
 * Every view draws through one shared WebGL renderer (see host.ts): any number of stages and thumbs
 * can be mounted together, on any page, with one GPU context for the whole app.
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import { PAPER } from './robot/look';
import { preloadSceneHost } from './host';
import { StageView } from './stage';
import { ThumbView } from './thumb';

export interface RobotStageProps {
  /** Engine robot id — a fleet robot ("A2") or a Test Lab copy ("LAB:A2:test"). */
  robotId: string;
  /** Optional second robot drawn at the same base as a blue see-through ghost (the lab baseline). */
  ghostRobotId?: string | null;
  /** Orbit / zoom / click joints and parts. Default true. */
  interactive?: boolean;
  /** Compact framing for small panels (tighter margins, no floor lettering). Default false. */
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}

const FILL: CSSProperties = { position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: PAPER };

/**
 * The 3D twin viewer: one robot on the studio floor, with the camera rig, exploded view, view modes
 * and labels driven by `useUi` (joint / component selection, viewMode, exploded, showLabels, autoOrbit,
 * reframeTick). Fills its parent element.
 */
export function RobotStage({ robotId, ghostRobotId = null, interactive = true, compact = false, className, style }: RobotStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const view = useRef<StageView | null>(null);
  useEffect(() => {
    const v = new StageView(ref.current!);
    view.current = v;
    return () => {
      v.dispose();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    view.current?.setProps({ robotId, ghostRobotId: ghostRobotId ?? null, interactive, compact });
  }, [robotId, ghostRobotId, interactive, compact]);
  return <div ref={ref} className={className} style={style ? { ...FILL, ...style } : FILL} />;
}

export interface RobotThumbProps {
  robotId: string;
  className?: string;
  style?: CSSProperties;
}

/** Small live 3D picture of a robot for cards and lists: moving, not interactive. Fills its parent. */
export function RobotThumb({ robotId, className, style }: RobotThumbProps) {
  const ref = useRef<HTMLDivElement>(null);
  const view = useRef<ThumbView | null>(null);
  useEffect(() => {
    const v = new ThumbView(ref.current!);
    view.current = v;
    return () => {
      v.dispose();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    view.current?.setRobot(robotId);
  }, [robotId]);
  return <div ref={ref} className={className} style={style ? { ...FILL, ...style } : FILL} aria-hidden="true" />;
}

/** Start loading robot meshes and warming the 3D renderer (call once, early). */
export function preloadScene(): void {
  preloadSceneHost();
}
