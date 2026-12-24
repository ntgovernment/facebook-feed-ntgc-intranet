module.exports = function (source) {
  const autoInit =
    'd(function(){d("."+ib+\':not([data-auto="false"])\').fotorama()})';
  if (!source.includes(autoInit)) {
    throw new Error("Unsupported Fotorama source: automatic initialization changed.");
  }

  // Keep the legacy plugin private and leave host-page galleries untouched.
  return `var jQuery = require("jquery"); var fotoramaVersion;\n${source.replace(autoInit, "void 0")}`;
};
