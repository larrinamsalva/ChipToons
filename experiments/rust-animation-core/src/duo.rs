//! Two-character blocking and ground-contact walk prototype.
use std::f64::consts::{PI,TAU};
#[derive(Clone,Copy,Debug)]
struct Actor { x:f64, lift:f64, left_foot:f64, right_foot:f64, left_up:f64, right_up:f64, left_arm:f64, right_arm:f64, eyes:f64, mouth:f64, tilt:f64 }
fn smooth(t:f64)->f64 { let t=t.clamp(0.0,1.0); t*t*(3.0-2.0*t) }
// Feet alternate stance and swing. Each stance is fixed in world X.
fn foot(t:f64, offset:f64)->(f64,f64) {
    let phase=t+offset;
    let cycle=phase.floor();
    let u=phase-cycle;
    let base=cycle*24.0-offset*24.0;
    let swing=((u-0.5)*2.0).clamp(0.0,1.0);
    (base+24.0*smooth(swing), 9.0*(PI*swing).sin())
}
fn actor(scene:&str, who:u32, frame:u32)->Actor {
    let t=f64::from(frame.min(96))/24.0;
    let mut a=Actor {x:if who==0 {105.0}else{255.0},lift:0.0,left_foot:-12.0,right_foot:12.0,left_up:0.0,right_up:0.0,left_arm:0.0,right_arm:0.0,eyes:if frame%48>=17&&frame%48<=19{0.12}else{1.0},mouth:1.0,tilt:0.0};
    match scene {
        "walk" => {
            let start=if who==0 {58.0}else{192.0};
            a.x=start+24.0*t;
            let (l,lu)=foot(t,0.0); let (r,ru)=foot(t,0.5);
            a.left_foot=start-12.0+l-a.x; a.right_foot=start+12.0+r-a.x;
            a.left_up=lu; a.right_up=ru;
            a.left_arm=25.0*(TAU*t).sin(); a.right_arm=-a.left_arm;
        },
        "hello" => {
            let local=t-if who==0 {0.2}else{1.5};
            let env=smooth(local/0.35)*smooth((1.5-local)/0.35);
            let angle=env*(120.0+18.0*(TAU*2.5*local).sin());
            if who==0 {a.right_arm=-angle;}else{a.left_arm=angle;}
            a.mouth=1.0+0.5*env;
        },
        "party" => {
            let beat=(TAU*t).sin();
            a.lift=12.0*beat.abs();
            a.left_arm=95.0+30.0*beat; a.right_arm=-95.0+30.0*beat;
            a.tilt=6.0*beat*(if who==0{1.0}else{-1.0});
            a.mouth=1.5;
        },
        "happy" => {a.mouth=1.5;},
        "surprised" => {a.mouth=0.0; a.eyes=1.25;},
        "worried" => {a.mouth=-0.8; a.tilt=if who==0 {5.0}else{-5.0};},
        _=>unreachable!()
    }
    a
}
pub fn print_duo(){
    println!("scene,actor,frame,x,lift,left_foot,right_foot,left_up,right_up,left_arm,right_arm,eyes,mouth,tilt");
    for scene in ["walk","hello","party","happy","surprised","worried"] {for frame in 0..=96 {for who in 0..=1 {
        let a=actor(scene,who,frame);
        println!("{scene},{who},{frame},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4}",a.x,a.lift,a.left_foot,a.right_foot,a.left_up,a.right_up,a.left_arm,a.right_arm,a.eyes,a.mouth,a.tilt);
    }}}
}
#[cfg(test)]
mod tests{
    use super::*;
    #[test] fn planted_foot_stays_in_world_space(){
        for who in 0..=1 {let a=actor("walk",who,0);let b=actor("walk",who,6);
            assert!((a.x+a.left_foot-b.x-b.left_foot).abs()<1e-9);
            assert_eq!(b.left_up,0.0);assert!(b.right_up>8.0);}
        let a=actor("walk",0,0);let b=actor("walk",0,96);assert_eq!(b.x-a.x,96.0);
    }
    #[test] fn wave_and_response(){
        assert!(actor("hello",0,20).right_arm< -90.0);
        assert_eq!(actor("hello",1,20).left_arm,0.0);
        assert!(actor("hello",1,55).left_arm>90.0);
        assert_eq!(actor("hello",0,55).right_arm,0.0);
    }
    #[test] fn expression_presets(){
        assert!(actor("happy",0,0).mouth>1.0);
        assert_eq!(actor("surprised",0,0).mouth,0.0);
        assert!(actor("worried",1,0).mouth<0.0);
    }
    #[test] fn party_and_spacing(){
        assert!(actor("party",0,6).lift>11.0);
        for scene in ["walk","hello","party","happy","surprised","worried"] {for f in 0..=96{
            assert!(actor(scene,1,f).x-actor(scene,0,f).x>=134.0);
        }}
    }
}
