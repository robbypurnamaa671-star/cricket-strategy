/** App mark: a wagon wheel and ball. Same artwork as the launcher icon, without the app name. */
export function Logo({ size = 40 }: { size?: number }) {
  return <img src="./logo.webp" width={size} height={size} alt="" draggable={false} />
}
