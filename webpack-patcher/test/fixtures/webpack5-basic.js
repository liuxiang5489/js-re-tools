// Minimal webpack5 bundle for testing
(self.webpackChunkmyapp = self.webpackChunkmyapp || []).push([
  [179],
  {
    100: function(module, exports, __webpack_require__) {
      exports.double = function(n) { return n * 2; };
    },
    200: function(module, exports, __webpack_require__) {
      var lib = __webpack_require__(100);
      module.exports = function process(n) { return lib.double(n) + 1; };
    },
    300: function(module, exports, __webpack_require__) {
      var process = __webpack_require__(200);
      module.exports = { result: process(5) };
    }
  },
  [300]
]);
