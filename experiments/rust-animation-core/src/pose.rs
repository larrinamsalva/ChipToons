//! Deterministic cartoon poses at 24 fps; angles in degrees.
use std::f64::consts::TAU;
#[derive(Clone, Copy, Debug)]
struct Pose { x:f64, lift:f64, left_arm:f64, right_arm:f64, left_leg:f64, right_leg:f64, eyes:f64, tilt:f64, smile:f64 }
fn pose(action:&str, frame:u32)->Pose {
    let t = f64::from(frame.min(48)) / 48.0;
    let phase = TAU * 3.0 * t;
    let swing = phase.sin();
    let mut p = Pose { x:100.0, lift:0.0, left_arm:0.0, right_arm:0.0, left_leg:0.0, right_leg:0.0, eyes:if (17..=19).contains(&frame) || (41..=43).contains(&frame) {0.12} else {1.0}, tilt:0.0, smile:1.0 };
    match action {
        "walk" => {
            p.x = 200.0*t;
            p.lift = 3.0*swing.abs();
            p.left_leg=25.0*swing; p.right_leg=-p.left_leg;
            p.left_arm=-30.0*swing; p.right_arm=-p.left_arm;
        },
        "jump" => {
            p.lift=48.0*4.0*t*(1.0-t);
            p.left_arm=-60.0*(std::f64::consts::PI*t).sin();
            p.right_arm=-p.left_arm;
            p.left_leg=12.0*(std::f64::consts::PI*t).sin();
            p.right_leg=-p.left_leg;
            p.smile=1.0+0.6*(std::f64::consts::PI*t).sin();
        },
        "dance" => {
            p.x=100.0+20.0*swing;
            p.lift=6.0*swing.abs();
            p.left_arm=-45.0-35.0*swing; p.right_arm=45.0-35.0*swing;
            p.left_leg=18.0*swing; p.right_leg=-p.left_leg;
            p.tilt=8.0*swing;
        },
        _ => unreachable!("known demo actions only")
    }
    p
}
pub fn print_poses() {
    println!("action,frame,x,lift,left_arm,right_arm,left_leg,right_leg,eyes,tilt,smile");
    for action in ["walk","jump","dance"] {
        for frame in 0..=48 {
            let p=pose(action,frame);
            println!("{action},{frame},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4},{:.4}",p.x,p.lift,p.left_arm,p.right_arm,p.left_leg,p.right_leg,p.eyes,p.tilt,p.smile);
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn walk_moves_and_alternates() {
        assert_eq!(pose("walk",0).x,0.0);
        assert_eq!(pose("walk",48).x,200.0);
        let a=pose("walk",4); let b=pose("walk",12);
        assert!(a.left_leg>20.0 && b.left_leg< -20.0);
        assert_eq!(a.left_leg,-a.right_leg);
        assert!(a.left_arm*a.left_leg<0.0);
    }
    #[test] fn jump_has_grounded_endpoints() {
        assert_eq!(pose("jump",0).lift,0.0);
        assert_eq!(pose("jump",24).lift,48.0);
        assert_eq!(pose("jump",48).lift,0.0);
        assert!(pose("jump",24).smile>1.0);
    }
    #[test] fn dance_and_blink() {
        assert!(pose("dance",4).tilt>7.0);
        assert!(pose("dance",12).tilt< -7.0);
        assert!(pose("walk",18).eyes<0.2);
        assert_eq!(pose("walk",20).eyes,1.0);
    }
}
