export const trace = { builds: 0, renders: 0, resizes: 0, refreshed: 0 };
export class View {
 build(sim) {trace.sim=sim;trace.builds++}
 render(sim,yaw,pitch) {trace.sim=sim;trace.yaw=yaw;trace.pitch=pitch;trace.renders++}
 resize(){trace.resizes++}
 refreshPortals(){trace.refreshed++}
}
