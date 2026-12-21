import { EventEmitter } from "node:events";

const bus = globalThis.knowGrowLearningBus ??= new EventEmitter();
export function announce(id) {
  bus.emit(String(id));
}

export function subscribe(id, callback) {
  const event = String(id);
  bus.on(event,callback);
  return () => bus.off(event,callback);
}
