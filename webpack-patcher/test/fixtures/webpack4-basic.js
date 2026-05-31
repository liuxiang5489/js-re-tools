// Minimal webpack4 bundle for testing
// Modules:
//   "utils" - exports a helper function, depends on "math"
//   "math"  - exports add/subtract, no dependencies
//   "app"   - entry point, depends on "utils"
//   "config" - exports config object, no dependencies

webpackJsonp.push([
  [0],
  {
    "math": function(module, exports, __webpack_require__) {
      exports.add = function(a, b) { return a + b; };
      exports.subtract = function(a, b) { return a - b; };
    },
    "utils": function(module, exports, __webpack_require__) {
      var math = __webpack_require__("math");
      exports.formatResult = function(val) { return "Result: " + val; };
      exports.calculate = function(a, b) { return math.add(a, b); };
    },
    "config": function(module, exports, __webpack_require__) {
      module.exports = { debug: true, version: "1.0.0" };
    },
    "app": function(module, exports, __webpack_require__) {
      var utils = __webpack_require__("utils");
      var config = __webpack_require__("config");
      var result = utils.calculate(1, 2);
      module.exports = { result: utils.formatResult(result), config: config };
    }
  },
  ["app"]
]);
