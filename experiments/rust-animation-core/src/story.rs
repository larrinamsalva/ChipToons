//! Storyboard clock, camera and dialogue cues for a 12-second cartoon.
const SCENE_FRAMES:u32=96;
const TOTAL:u32=SCENE_FRAMES*3;
#[derive(Debug)]
struct Shot { scene:u32, local:u32, center:f64, zoom:f64, fade:f64, cue:u32 }
fn smooth(t:f64)->f64{let t=t.clamp(0.0,1.0);t*t*(3.0-2.0*t)}
fn shot(frame:u32)->Shot{
 let frame=frame.min(TOTAL);
 let scene=(frame/SCENE_FRAMES).min(2);
 let local=frame-scene*SCENE_FRAMES;
 let t=f64::from(local)/24.0;
 let (center,zoom,cue)=match scene{
  0=>(180.0-22.0*smooth(t/2.0)+22.0*smooth((t-2.0)/2.0),1.0+0.10*smooth(t/2.0),if local<48{1}else{2}),
  1=>(125.0+24.0*t,1.10,if local<48{3}else{4}),
  _=>(180.0,1.0+0.12*smooth(t/2.0),if local<48{5}else{6})
 };
 let fade=1.0-(smooth(f64::from(local)/8.0)*smooth(f64::from(SCENE_FRAMES-local)/8.0));
 Shot{scene,local,center,zoom,fade,cue}
}
pub fn print_story(){
 println!("frame,scene,local,center,zoom,fade,cue");
 for frame in 0..=TOTAL{
  let s=shot(frame);
  println!("{frame},{},{},{:.4},{:.4},{:.4},{}",s.scene,s.local,s.center,s.zoom,s.fade,s.cue);
 }
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test] fn boundaries_and_end(){
  assert_eq!((shot(95).scene,shot(95).local),(0,95));
  assert_eq!((shot(96).scene,shot(96).local),(1,0));
  assert_eq!((shot(192).scene,shot(192).local),(2,0));
  assert_eq!((shot(288).scene,shot(288).local),(2,96));
  assert_eq!(shot(500).local,96);
 }
 #[test] fn camera_follows_walk(){
  assert_eq!(shot(96).center,125.0);
  assert_eq!(shot(144).center,173.0);
  assert_eq!(shot(191).zoom,1.10);
 }
 #[test] fn fades_and_cues(){
  for i in [0,96,192,288]{assert_eq!(shot(i).fade,1.0);}
  assert_eq!(shot(24).fade,0.0);
  assert_eq!((shot(47).cue,shot(48).cue),(1,2));
  assert_eq!(shot(240).cue,6);
 }
}
