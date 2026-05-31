// Static object webpack format for testing
var __webpack_modules__ = {
  "core": function(module, exports, __webpack_require__) {
    exports.init = function() { return "initialized"; };
  },
  "helper": function(module, exports, __webpack_require__) {
    var core = __webpack_require__("core");
    exports.run = function() { return core.init() + " and running"; };
  },
  "main": function(module, exports, __webpack_require__) {
    var helper = __webpack_require__("helper");
    module.exports = { status: helper.run() };
  }
};

var __webpack_module_cache__ = {};

function __webpack_require__(moduleId) {
  if(__webpack_module_cache__[moduleId]) {
    return __webpack_module_cache__[moduleId].exports;
  }
  var module = __webpack_module_cache__[moduleId] = { exports: {} };
  __webpack_modules__[moduleId](module, module.exports, __webpack_require__);
  return module.exports;
}

var __webpack_exports__ = __webpack_require__("main");
