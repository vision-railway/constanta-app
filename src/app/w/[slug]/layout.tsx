export default function WorkspaceLayout({
  children,
  modal,
}: LayoutProps<"/w/[slug]">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
