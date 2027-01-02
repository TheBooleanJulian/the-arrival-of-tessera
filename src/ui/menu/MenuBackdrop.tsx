/**
 * Placeholder main-menu backdrop. It stands in until a scene from the first arc can be rendered
 * behind the menu. Simple gradient and grid from brand tokens, no imagery.
 */
export function MenuBackdrop() {
  return (
    <div className="menu-backdrop" aria-hidden="true" data-testid="menu-backdrop">
      <div className="menu-backdrop__grid" />
      <p className="menu-backdrop__note">Placeholder backdrop</p>
    </div>
  );
}
