// ChipToons shared browser motion curve, from the verified Rust experiment.
// No DOM, networking, project data or dependencies.
#[no_mangle]
pub extern "C" fn smoothstep(value: f64) -> f64 {
    let p = if value.is_finite() { value.clamp(0.0, 1.0) } else { 0.0 };
    p * p * (3.0 - 2.0 * p)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn endpoints_and_quarters() {
        assert_eq!(smoothstep(-1.0), 0.0);
        assert_eq!(smoothstep(0.25), 0.15625);
        assert_eq!(smoothstep(0.5), 0.5);
        assert_eq!(smoothstep(0.75), 0.84375);
        assert_eq!(smoothstep(2.0), 1.0);
        assert_eq!(smoothstep(f64::NAN), 0.0);
    }
}
