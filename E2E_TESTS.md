# Playwright E2E Tests

What `npm run test:e2e` covers, grouped by feature. **53 tests across 37 spec
files**.

Specs live in [`e2e/`](e2e/); shared setup and API helpers are in
[`e2e/fixtures.ts`](e2e/fixtures.ts). Most fixtures build their data over HTTP;
`seedUser` is the exception and writes to the stack's database directly,
because the backend has no endpoint that creates users.

Every request runs as a seeded super user unless a test asks for someone else.
The backend no longer takes API keys, and a real login needs OpenStreetMap, so
the harness logs in by signing the backend's session cookie itself with the
test stack's `APPLICATION_SECRET` (`sessionCookie` in `e2e/fixtures.ts`). Any
seeded user can be acted as this way (`otherMapperPage`, `memberPage`, `pageAs`).
`e2e/global-setup.ts` seeds the super user and restarts the backend once so it
picks them up from `MR_SUPER_ACCOUNTS`, which it reads only at boot.

---

## Challenges

**Browsing** — [`challenge-browse.spec.ts`](e2e/challenge-browse.spec.ts)
- A user can start mapping a challenge from its challenge page
- A user can comment on a challenge from the comments modal

**Finding** — [`challenge-search.spec.ts`](e2e/challenge-search.spec.ts)
- A user can find a challenge by name or ID using the header search bar

**Create form** — [`challenge-form-create.spec.ts`](e2e/challenge-form-create.spec.ts)
- Creating a challenge stores every field the form offers, in the chosen project

**Task sources** — [`challenge-sources.spec.ts`](e2e/challenge-sources.spec.ts)
- A challenge made from a feature collection gets one task per feature
- A challenge made from an Overpass query gets a task per element

**Rebuilding tasks** — [`challenge-rebuild.spec.ts`](e2e/challenge-rebuild.spec.ts)
- Uploading a file on a challenge's tasks page adds its tasks

**Edit form** — [`challenge-form-edit.spec.ts`](e2e/challenge-form-edit.spec.ts)
- Editing every field saves each one

**Cloning** — [`challenge-clone.spec.ts`](e2e/challenge-clone.spec.ts)
- Cloning a challenge from its project creates a new challenge prefilled from the source
- A clone of an Overpass challenge starts from the source's query, with a blank name

**Lifecycle** — [`challenge-lifecycle.spec.ts`](e2e/challenge-lifecycle.spec.ts)
- Visibility and pausing save straight away and survive a reload
- An unworked challenge can be deleted from its page, which returns to the list
- A challenge can be moved to another project

**Managers** — [`challenge-managers.spec.ts`](e2e/challenge-managers.spec.ts)
- A user can be added as a manager and shows up with their role

**Finishing a challenge** — [`challenge-completion.spec.ts`](e2e/challenge-completion.spec.ts)
- Working through every task of a challenge ends on the completed challenge page

## Tasks

**Comments** — [`task-comments.spec.ts`](e2e/task-comments.spec.ts)
- A user can comment on a task and see it in the task activity feed

**Skipping and locks** — [`task-edit-workflow.spec.ts`](e2e/task-edit-workflow.spec.ts)
- Skipping the only open task brings it back
- Leaving a task and coming back keeps the lock, and Unlock releases it
- Another mapper is told who holds the lock and can only preview the task

**Features and bundles** — [`task-feature-collection.spec.ts`](e2e/task-feature-collection.spec.ts)
- Every feature of a FeatureCollection task is listed
- Tasks can be bundled by drawing on the map, and the bundle cleared

**Opening an editor** — [`editor-launch.spec.ts`](e2e/editor-launch.spec.ts)
- ID opens on openstreetmap.org with the task element, map, comment and source
- Edit in JOSM asks JOSM to load the task area with the changeset comment
- The chosen default editor is saved and opened by the main editor button

**Change files** — [`change-file.spec.ts`](e2e/change-file.spec.ts)
- Edit in new JOSM layer loads the task area and imports the task change file

**Instructions** — [`task-instructions.spec.ts`](e2e/task-instructions.spec.ts)
- Instructions stay filled in once the mapper starts working the task

**Tag fixes** — [`tag-fix-completion.spec.ts`](e2e/tag-fix-completion.spec.ts)
- A tag fix is shown against the element's current tags in OpenStreetMap
- Working a tag-fix task opens the embedded iD on the element

**Bulk actions** — [`bulk-task-actions.spec.ts`](e2e/bulk-task-actions.spec.ts)
- Selected tasks can be given a new status, leaving the rest alone

**Task table** — [`bulk-task-filters.spec.ts`](e2e/bulk-task-filters.spec.ts)
- The status filter narrows the table and Clear brings every task back

## Projects

**Browsing** — [`project-browse.spec.ts`](e2e/project-browse.spec.ts)
- A user can search for a project and browse to its challenge list

**Form** — [`project-form.spec.ts`](e2e/project-form.spec.ts)
- Creating a project with every field filled in stores each value
- Editing every field of a project is saved and shown again on reload

**Detail pages** — [`project-detail.spec.ts`](e2e/project-detail.spec.ts)
- Archiving a project flags it as archived on its manage and public pages
- Deleting a project from its page schedules it for deletion

**Team managers** — [`project-team-managers.spec.ts`](e2e/project-team-managers.spec.ts)
- A team can be found by name and attached to the project
- An attached team can be detached again

**Team ownership** — [`project-team-ownership.spec.ts`](e2e/project-team-ownership.spec.ts)
- Choosing a team instead of No team on the form gives the project to that team

## Teams

**Lifecycle** — [`teams.spec.ts`](e2e/teams.spec.ts)
- A user can create a team, see it on the dashboard, and delete it

**Editing** — [`team-editing.spec.ts`](e2e/team-editing.spec.ts)
- A user can rename a team from its edit page

**Membership** — [`team-membership.spec.ts`](e2e/team-membership.spec.ts)
- A member can be invited to a team

**Detail page** — [`team-detail.spec.ts`](e2e/team-detail.spec.ts)
- A challenge given to a team shows up in its Challenges section
- A project the team manages shows up in its Projects section

## Who can manage

**Access** — [`manage-access.spec.ts`](e2e/manage-access.spec.ts)
- Someone with no role on a project or challenge is refused its management pages

## Settings and dashboard

**Account** — [`settings-account.spec.ts`](e2e/settings-account.spec.ts)
- Ignoring mentions is saved to the notification subscriptions

**Language** — [`localization.spec.ts`](e2e/localization.spec.ts)
- A chosen language is saved, translates the interface and survives a reload

**Map style** — [`map-style.spec.ts`](e2e/map-style.spec.ts)
- A layer picked from the imagery index is kept for the next map

**Dashboard** — [`dashboard-stats.spec.ts`](e2e/dashboard-stats.spec.ts)
- A mapper sees the points and tasks they earn on their dashboard

## Notifications

[`notifications-page.spec.ts`](e2e/notifications-page.spec.ts)
- Following a notification from the header opens the task and marks it read
- Selected notifications can be marked read and deleted together

## Super admin

**Users** — [`super-admin.spec.ts`](e2e/super-admin.spec.ts)
- The super-admin users page lists the signed-in super user

## Explore

**Location** — [`explore-location.spec.ts`](e2e/explore-location.spec.ts)
- Picking a location moves the map to it

**Filters and sort** — [`explore-filters.spec.ts`](e2e/explore-filters.spec.ts)
- The explore list follows its URL filters and re-sorts when another sort is picked

---

## Not covered

- **Logging in.** The harness signs its own session cookies, so the OSM OAuth
  flow itself is never exercised.
- **Applying a tag fix inside iD.** The embedded iD loads from a CDN and fetches
  its presets and imagery from there, so it never starts on the test stack.
  What a tag-fix task proposes, the editor it opens and how it is completed are
  covered; editing inside iD is not.
- **Saving a changeset**, which needs the real OpenStreetMap API.
- **What the external editors do** with the URL or commands they are handed.
  The hand-off to iD, Rapid and JOSM is checked; the editors themselves are
  stubbed. Level0's URL is only unit-tested.
- **Rules that unit tests already cover**, such as form validation, permission
  and status rules, and editor URLs, and **the backend's own rules**, which
  belong in its suite. These specs check that the pieces are wired together.
- **Task tags** — the task page has no way to edit them.

External services are stood in for locally: the specs route openstreetmap.org,
Rapid and the CDN to stubs, record the JOSM remote control on
`127.0.0.1:8111`, and serve remote GeoJSON and Overpass responses from small
servers on the host, which the backend reaches as `host.docker.internal`
(`docker-compose.test.yaml` maps it, and points the backend's Overpass URL at
port `E2E_OVERPASS_STUB_PORT`, 18555 by default). On Linux those servers must
listen on every interface, so CI sets `E2E_STUB_LISTEN_HOST=0.0.0.0`.

## Running them

```sh
npm run test:e2e          # full suite
npm run test:e2e:ui       # Playwright UI mode
npm run test:e2e:report   # last HTML report
```

The stack (Postgres, backend and API v3) comes up via `docker-compose.test.yaml`
on ports **9000** and **9001**. To run it beside a local backend, move it with
`E2E_BACKEND_PORT`/`E2E_BACKEND_URL` and `E2E_V3_PORT`/`E2E_API_V3_URL`, and
point the browser at the same ports in `.env.test.local`:

```sh
# .env.test.local
VITE_API_BASE_URL="http://localhost:9001"
VITE_MAP_ROULETTE_SERVER_WEBSOCKET_URL="ws://localhost:9001/ws"
VITE_API_V3_URL="http://localhost:9002"
```

```sh
E2E_BACKEND_PORT=9001 E2E_BACKEND_URL=http://localhost:9001 \
  E2E_V3_PORT=9002 E2E_API_V3_URL=http://localhost:9002 npm run test:e2e
```

**Backend work on an unmerged branch needs a locally built image.** The compose
file defaults to the published `main` image, which does not contain it — the
team and challenge-ownership specs 404 against it:

```sh
(cd ../maproulette-backend && docker build --platform linux/amd64 \
   -t maproulette-backend:local .)
MR_TEST_BACKEND_IMAGE=maproulette-backend:local npm run test:e2e
```
