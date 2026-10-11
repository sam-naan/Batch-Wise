/** Re-mounts on every navigation, so each page fades in and its blocks rise in sequence (see .page-enter). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
