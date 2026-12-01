// Stand-in for the Cumulocity 'fetch' module the widgets import.
// On Cumulocity it adds the logged-in session; here it hands the call to the demo API.
// © 2026 Bothynah Salem Alsnany. All rights reserved. See LICENSE.
export function fetch(path, init) {
  return window.fetch(path, init);
}
