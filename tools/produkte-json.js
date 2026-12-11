// Gibt die Produktliste aus products-data.js als JSON aus (für tools/erzeuge-seiten.py).
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const source = fs.readFileSync(path.join(__dirname, "..", "products-data.js"), "utf8");
const context = {};
vm.runInNewContext(source + ";this.products = products;", context);
process.stdout.write(JSON.stringify(context.products));
