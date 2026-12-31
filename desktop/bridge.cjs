const { readFileSync } = require("node:fs");
let pending = new Map(),
  sequence = 0;
function ask(type) {
  return new Promise((resolve) => {
    const id = ++sequence;
    pending.set(id, resolve);
    process.send({ type, id });
  });
}
process.on("disconnect", () => process.exit());
process.on("message", (message) => {
  if (message.type === "start") {
    global.desktopHost = {
      secret: message.secret,
      stage: (name) => process.send({ type: "stage", name }),
      trial: message.trial,
      activate: (target) => process.send({ type: "activate", target }),
      ready: (origin) => process.send({ type: "ready", origin }),
      chooseFolder: () => ask("folder"),
      async readBackup() {
        const path = await ask("file");
        if (path) return readFileSync(path);
      },
    };
    require("./server.cjs");
  } else if (pending.has(message.id)) {
    pending.get(message.id)(message.path);
    pending.delete(message.id);
  }
});
