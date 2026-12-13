//! Experimental, standalone frame sampler. No browser or project data access.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Point { x: f64, y: f64 }

#[derive(Clone, Copy, Debug)]
struct Keyframe { time: f64, point: Point }

fn sample(keys: &[Keyframe], time: f64) -> Result<Point, &'static str> {
    if keys.is_empty() || !time.is_finite() {
        return Err("missing keys or invalid time");
    }
    if keys.iter().any(|k| !k.time.is_finite() || k.time < 0.0
        || !k.point.x.is_finite() || !k.point.y.is_finite())
        || keys.windows(2).any(|w| w[0].time >= w[1].time) {
        return Err("keys must be finite and strictly increasing");
    }
    if time <= keys[0].time { return Ok(keys[0].point); }
    for pair in keys.windows(2) {
        let (a, b) = (pair[0], pair[1]);
        if time <= b.time {
            let t = (time - a.time) / (b.time - a.time);
            let t = t * t * (3.0 - 2.0 * t);
            return Ok(Point {
                x: a.point.x * (1.0 - t) + b.point.x * t,
                y: a.point.y * (1.0 - t) + b.point.y * t,
            });
        }
    }
    Ok(keys[keys.len() - 1].point)
}

fn frame_time(index: u64, fps: u32) -> Result<f64, &'static str> {
    if fps == 0 { return Err("fps must be positive"); }
    Ok(index as f64 / f64::from(fps))
}

mod pose;
mod duo;
mod story;

fn main() -> Result<(), &'static str> {
    if std::env::args().nth(1).as_deref() == Some("--story") {
        story::print_story();
        return Ok(());
    }
    if std::env::args().nth(1).as_deref() == Some("--duo") {
        duo::print_duo();
        return Ok(());
    }
    if std::env::args().nth(1).as_deref() == Some("--poses") {
        pose::print_poses();
        return Ok(());
    }
    let keys = [
        Keyframe { time: 0.0, point: Point { x: 0.0, y: 0.0 } },
        Keyframe { time: 1.0, point: Point { x: 100.0, y: 0.0 } },
        Keyframe { time: 2.0, point: Point { x: 200.0, y: 0.0 } },
    ];
    println!("frame,time_seconds,x,y");
    for i in 0..=48 {
        let time = frame_time(i, 24)?;
        let point = sample(&keys, time)?;
        println!("{i},{time:.6},{:.3},{:.3}", point.x, point.y);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn keys() -> [Keyframe; 2] {
        [
            Keyframe { time: 0.0, point: Point { x: 0.0, y: 0.0 } },
            Keyframe { time: 2.0, point: Point { x: 100.0, y: 20.0 } },
        ]
    }
    #[test]
    fn midpoint_and_easing() {
        assert_eq!(sample(&keys(), 1.0), Ok(Point { x: 50.0, y: 10.0 }));
        assert_eq!(sample(&keys(), 0.5).unwrap().x, 15.625);
    }
    #[test]
    fn clamps_and_exact_endpoints() {
        let k = keys();
        for (time, expected) in [(-1.0, k[0].point), (0.0, k[0].point),
            (2.0, k[1].point), (4.0, k[1].point)] {
            assert_eq!(sample(&k, time), Ok(expected));
        }
    }
    #[test]
    fn rejects_invalid_keys_and_times() {
        let k = keys();
        assert!(sample(&[], 0.0).is_err());
        assert!(sample(&k, f64::NAN).is_err());
        assert!(sample(&[k[1], k[0]], 0.0).is_err());
        assert!(sample(&[k[0], k[0]], 0.0).is_err());
        let mut bad = k;
        bad[0].point.x = f64::INFINITY;
        assert!(sample(&bad, 0.0).is_err());
    }
    #[test]
    fn frame_clock() {
        assert_eq!(frame_time(24, 24), Ok(1.0));
        assert_eq!(frame_time(48, 24), Ok(2.0));
        assert!(frame_time(0, 0).is_err());
    }
}
