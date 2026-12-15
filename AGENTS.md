<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
- Keep supplied technology, lab and application icon mappings in `src/lib/experience-icons.ts`; exact identifiers prevent icons from appearing on unrelated items.
- Render lab panoramas as one disposable cylindrical photo mesh with aspect-preserving dimensions from `src/lib/panorama.ts`, over a photo-free white sky; cancel pending image loads on lab changes to prevent stale or mixed photos.
- For U-Shape only, prepare a canvas texture with the sharp source centered at its original proportions and blurred source-derived padding, matching the startpoint treatment without changing the asset or other labs.
- Keep iXo's supplied dialogue and personalization in `src/lib/ixo-dialogue.ts`; `IxoGuide` owns synchronized speech, transient bubbles and reduced-motion-aware swimming.
- Use IxoGuide's in-flow featured variant on the guide-setup page; elsewhere it is a fixed overlay placed by `src/lib/ixo-placement.ts`.
- Keep RouteLoading as a transient technology-to-route transition in Experience, not a persisted step; all forward paths share it without changing the route calculation or direct tour.
- Share presentation-only card tilt handlers in `src/lib/card-tilt.ts`; scoped CSS provides gentle automatic drift and mouse tilt, with all card motion disabled for reduced motion.
- On desktop (≥768px) IxoGuide collects visible text and controls and lets `chooseIxoPlacement` pick his spot and bubble side (home bottom-right, move only when blocked); page containers reserve his lane with `.ixo-lane`. Phones keep the fixed bottom strip in CSS.
- IxoGuide uses the supplied still character and SVG pupils; shared easing drives bounded pupil motion and inner-character tilt, while outer idle float preserves layout and disables all motion for reduced motion.
- Let IxoGuide drift at most 2 cm per axis from his chosen spot toward the cursor, clamped by the viewport, the shared obstacle list and his own bubble so he never covers text or controls.
- Size page type, spacing and the technology orbit with viewport-aware clamps (vw and vh) instead of fixed breakpoints, and lay the app shell out as a flex column so the 360° tour fills the remaining height without magic header offsets.
- Keep the same IxoGuide instance through technology, RouteLoading and route; focus the loading heading once with preventScroll to avoid animation resets and scroll jumps.
- Keep iXo's sad reaction to "Zonder iXo verder" in IxoGuide's `mood` prop: drooping eyelids, lowered pupils, a tear and a small slump, with no bubble and no change to his neutral look elsewhere.
