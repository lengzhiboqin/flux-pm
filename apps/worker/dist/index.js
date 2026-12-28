import { createRequire as __fluxCreateRequire } from 'node:module';
const require = __fluxCreateRequire(import.meta.url);

var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except2, desc2) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except2)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc2 = __getOwnPropDesc(from, key)) || desc2.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/postgres-array@2.0.0/node_modules/postgres-array/index.js
var require_postgres_array = __commonJS({
  "node_modules/.pnpm/postgres-array@2.0.0/node_modules/postgres-array/index.js"(exports) {
    "use strict";
    exports.parse = function(source, transform) {
      return new ArrayParser(source, transform).parse();
    };
    var ArrayParser = class _ArrayParser {
      constructor(source, transform) {
        this.source = source;
        this.transform = transform || identity;
        this.position = 0;
        this.entries = [];
        this.recorded = [];
        this.dimension = 0;
      }
      isEof() {
        return this.position >= this.source.length;
      }
      nextCharacter() {
        var character = this.source[this.position++];
        if (character === "\\") {
          return {
            value: this.source[this.position++],
            escaped: true
          };
        }
        return {
          value: character,
          escaped: false
        };
      }
      record(character) {
        this.recorded.push(character);
      }
      newEntry(includeEmpty) {
        var entry;
        if (this.recorded.length > 0 || includeEmpty) {
          entry = this.recorded.join("");
          if (entry === "NULL" && !includeEmpty) {
            entry = null;
          }
          if (entry !== null) entry = this.transform(entry);
          this.entries.push(entry);
          this.recorded = [];
        }
      }
      consumeDimensions() {
        if (this.source[0] === "[") {
          while (!this.isEof()) {
            var char2 = this.nextCharacter();
            if (char2.value === "=") break;
          }
        }
      }
      parse(nested) {
        var character, parser, quote;
        this.consumeDimensions();
        while (!this.isEof()) {
          character = this.nextCharacter();
          if (character.value === "{" && !quote) {
            this.dimension++;
            if (this.dimension > 1) {
              parser = new _ArrayParser(this.source.substr(this.position - 1), this.transform);
              this.entries.push(parser.parse(true));
              this.position += parser.position - 2;
            }
          } else if (character.value === "}" && !quote) {
            this.dimension--;
            if (!this.dimension) {
              this.newEntry();
              if (nested) return this.entries;
            }
          } else if (character.value === '"' && !character.escaped) {
            if (quote) this.newEntry(true);
            quote = !quote;
          } else if (character.value === "," && !quote) {
            this.newEntry();
          } else {
            this.record(character.value);
          }
        }
        if (this.dimension !== 0) {
          throw new Error("array dimension not balanced");
        }
        return this.entries;
      }
    };
    function identity(value) {
      return value;
    }
  }
});

// node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/arrayParser.js
var require_arrayParser = __commonJS({
  "node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/arrayParser.js"(exports, module) {
    var array = require_postgres_array();
    module.exports = {
      create: function(source, transform) {
        return {
          parse: function() {
            return array.parse(source, transform);
          }
        };
      }
    };
  }
});

// node_modules/.pnpm/postgres-date@1.0.7/node_modules/postgres-date/index.js
var require_postgres_date = __commonJS({
  "node_modules/.pnpm/postgres-date@1.0.7/node_modules/postgres-date/index.js"(exports, module) {
    "use strict";
    var DATE_TIME = /(\d{1,})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(\.\d{1,})?.*?( BC)?$/;
    var DATE = /^(\d{1,})-(\d{2})-(\d{2})( BC)?$/;
    var TIME_ZONE = /([Z+-])(\d{2})?:?(\d{2})?:?(\d{2})?/;
    var INFINITY = /^-?infinity$/;
    module.exports = function parseDate(isoDate) {
      if (INFINITY.test(isoDate)) {
        return Number(isoDate.replace("i", "I"));
      }
      var matches = DATE_TIME.exec(isoDate);
      if (!matches) {
        return getDate(isoDate) || null;
      }
      var isBC = !!matches[8];
      var year = parseInt(matches[1], 10);
      if (isBC) {
        year = bcYearToNegativeYear(year);
      }
      var month = parseInt(matches[2], 10) - 1;
      var day = matches[3];
      var hour = parseInt(matches[4], 10);
      var minute = parseInt(matches[5], 10);
      var second = parseInt(matches[6], 10);
      var ms = matches[7];
      ms = ms ? 1e3 * parseFloat(ms) : 0;
      var date2;
      var offset = timeZoneOffset(isoDate);
      if (offset != null) {
        date2 = new Date(Date.UTC(year, month, day, hour, minute, second, ms));
        if (is0To99(year)) {
          date2.setUTCFullYear(year);
        }
        if (offset !== 0) {
          date2.setTime(date2.getTime() - offset);
        }
      } else {
        date2 = new Date(year, month, day, hour, minute, second, ms);
        if (is0To99(year)) {
          date2.setFullYear(year);
        }
      }
      return date2;
    };
    function getDate(isoDate) {
      var matches = DATE.exec(isoDate);
      if (!matches) {
        return;
      }
      var year = parseInt(matches[1], 10);
      var isBC = !!matches[4];
      if (isBC) {
        year = bcYearToNegativeYear(year);
      }
      var month = parseInt(matches[2], 10) - 1;
      var day = matches[3];
      var date2 = new Date(year, month, day);
      if (is0To99(year)) {
        date2.setFullYear(year);
      }
      return date2;
    }
    function timeZoneOffset(isoDate) {
      if (isoDate.endsWith("+00")) {
        return 0;
      }
      var zone = TIME_ZONE.exec(isoDate.split(" ")[1]);
      if (!zone) return;
      var type = zone[1];
      if (type === "Z") {
        return 0;
      }
      var sign = type === "-" ? -1 : 1;
      var offset = parseInt(zone[2], 10) * 3600 + parseInt(zone[3] || 0, 10) * 60 + parseInt(zone[4] || 0, 10);
      return offset * sign * 1e3;
    }
    function bcYearToNegativeYear(year) {
      return -(year - 1);
    }
    function is0To99(num) {
      return num >= 0 && num < 100;
    }
  }
});

// node_modules/.pnpm/xtend@4.0.2/node_modules/xtend/mutable.js
var require_mutable = __commonJS({
  "node_modules/.pnpm/xtend@4.0.2/node_modules/xtend/mutable.js"(exports, module) {
    module.exports = extend;
    var hasOwnProperty = Object.prototype.hasOwnProperty;
    function extend(target) {
      for (var i = 1; i < arguments.length; i++) {
        var source = arguments[i];
        for (var key in source) {
          if (hasOwnProperty.call(source, key)) {
            target[key] = source[key];
          }
        }
      }
      return target;
    }
  }
});

// node_modules/.pnpm/postgres-interval@1.2.0/node_modules/postgres-interval/index.js
var require_postgres_interval = __commonJS({
  "node_modules/.pnpm/postgres-interval@1.2.0/node_modules/postgres-interval/index.js"(exports, module) {
    "use strict";
    var extend = require_mutable();
    module.exports = PostgresInterval;
    function PostgresInterval(raw) {
      if (!(this instanceof PostgresInterval)) {
        return new PostgresInterval(raw);
      }
      extend(this, parse(raw));
    }
    var properties = ["seconds", "minutes", "hours", "days", "months", "years"];
    PostgresInterval.prototype.toPostgres = function() {
      var filtered = properties.filter(this.hasOwnProperty, this);
      if (this.milliseconds && filtered.indexOf("seconds") < 0) {
        filtered.push("seconds");
      }
      if (filtered.length === 0) return "0";
      return filtered.map(function(property) {
        var value = this[property] || 0;
        if (property === "seconds" && this.milliseconds) {
          value = (value + this.milliseconds / 1e3).toFixed(6).replace(/\.?0+$/, "");
        }
        return value + " " + property;
      }, this).join(" ");
    };
    var propertiesISOEquivalent = {
      years: "Y",
      months: "M",
      days: "D",
      hours: "H",
      minutes: "M",
      seconds: "S"
    };
    var dateProperties = ["years", "months", "days"];
    var timeProperties = ["hours", "minutes", "seconds"];
    PostgresInterval.prototype.toISOString = PostgresInterval.prototype.toISO = function() {
      var datePart = dateProperties.map(buildProperty, this).join("");
      var timePart = timeProperties.map(buildProperty, this).join("");
      return "P" + datePart + "T" + timePart;
      function buildProperty(property) {
        var value = this[property] || 0;
        if (property === "seconds" && this.milliseconds) {
          value = (value + this.milliseconds / 1e3).toFixed(6).replace(/0+$/, "");
        }
        return value + propertiesISOEquivalent[property];
      }
    };
    var NUMBER = "([+-]?\\d+)";
    var YEAR = NUMBER + "\\s+years?";
    var MONTH = NUMBER + "\\s+mons?";
    var DAY = NUMBER + "\\s+days?";
    var TIME = "([+-])?([\\d]*):(\\d\\d):(\\d\\d)\\.?(\\d{1,6})?";
    var INTERVAL = new RegExp([YEAR, MONTH, DAY, TIME].map(function(regexString) {
      return "(" + regexString + ")?";
    }).join("\\s*"));
    var positions = {
      years: 2,
      months: 4,
      days: 6,
      hours: 9,
      minutes: 10,
      seconds: 11,
      milliseconds: 12
    };
    var negatives = ["hours", "minutes", "seconds", "milliseconds"];
    function parseMilliseconds(fraction) {
      var microseconds = fraction + "000000".slice(fraction.length);
      return parseInt(microseconds, 10) / 1e3;
    }
    function parse(interval2) {
      if (!interval2) return {};
      var matches = INTERVAL.exec(interval2);
      var isNegative = matches[8] === "-";
      return Object.keys(positions).reduce(function(parsed, property) {
        var position = positions[property];
        var value = matches[position];
        if (!value) return parsed;
        value = property === "milliseconds" ? parseMilliseconds(value) : parseInt(value, 10);
        if (!value) return parsed;
        if (isNegative && ~negatives.indexOf(property)) {
          value *= -1;
        }
        parsed[property] = value;
        return parsed;
      }, {});
    }
  }
});

// node_modules/.pnpm/postgres-bytea@1.0.1/node_modules/postgres-bytea/index.js
var require_postgres_bytea = __commonJS({
  "node_modules/.pnpm/postgres-bytea@1.0.1/node_modules/postgres-bytea/index.js"(exports, module) {
    "use strict";
    var bufferFrom = Buffer.from || Buffer;
    module.exports = function parseBytea(input) {
      if (/^\\x/.test(input)) {
        return bufferFrom(input.substr(2), "hex");
      }
      var output = "";
      var i = 0;
      while (i < input.length) {
        if (input[i] !== "\\") {
          output += input[i];
          ++i;
        } else {
          if (/[0-7]{3}/.test(input.substr(i + 1, 3))) {
            output += String.fromCharCode(parseInt(input.substr(i + 1, 3), 8));
            i += 4;
          } else {
            var backslashes = 1;
            while (i + backslashes < input.length && input[i + backslashes] === "\\") {
              backslashes++;
            }
            for (var k = 0; k < Math.floor(backslashes / 2); ++k) {
              output += "\\";
            }
            i += Math.floor(backslashes / 2) * 2;
          }
        }
      }
      return bufferFrom(output, "binary");
    };
  }
});

// node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/textParsers.js
var require_textParsers = __commonJS({
  "node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/textParsers.js"(exports, module) {
    var array = require_postgres_array();
    var arrayParser = require_arrayParser();
    var parseDate = require_postgres_date();
    var parseInterval = require_postgres_interval();
    var parseByteA = require_postgres_bytea();
    function allowNull(fn) {
      return function nullAllowed(value) {
        if (value === null) return value;
        return fn(value);
      };
    }
    function parseBool(value) {
      if (value === null) return value;
      return value === "TRUE" || value === "t" || value === "true" || value === "y" || value === "yes" || value === "on" || value === "1";
    }
    function parseBoolArray(value) {
      if (!value) return null;
      return array.parse(value, parseBool);
    }
    function parseBaseTenInt(string) {
      return parseInt(string, 10);
    }
    function parseIntegerArray(value) {
      if (!value) return null;
      return array.parse(value, allowNull(parseBaseTenInt));
    }
    function parseBigIntegerArray(value) {
      if (!value) return null;
      return array.parse(value, allowNull(function(entry) {
        return parseBigInteger(entry).trim();
      }));
    }
    var parsePointArray = function(value) {
      if (!value) {
        return null;
      }
      var p = arrayParser.create(value, function(entry) {
        if (entry !== null) {
          entry = parsePoint(entry);
        }
        return entry;
      });
      return p.parse();
    };
    var parseFloatArray = function(value) {
      if (!value) {
        return null;
      }
      var p = arrayParser.create(value, function(entry) {
        if (entry !== null) {
          entry = parseFloat(entry);
        }
        return entry;
      });
      return p.parse();
    };
    var parseStringArray = function(value) {
      if (!value) {
        return null;
      }
      var p = arrayParser.create(value);
      return p.parse();
    };
    var parseDateArray = function(value) {
      if (!value) {
        return null;
      }
      var p = arrayParser.create(value, function(entry) {
        if (entry !== null) {
          entry = parseDate(entry);
        }
        return entry;
      });
      return p.parse();
    };
    var parseIntervalArray = function(value) {
      if (!value) {
        return null;
      }
      var p = arrayParser.create(value, function(entry) {
        if (entry !== null) {
          entry = parseInterval(entry);
        }
        return entry;
      });
      return p.parse();
    };
    var parseByteAArray = function(value) {
      if (!value) {
        return null;
      }
      return array.parse(value, allowNull(parseByteA));
    };
    var parseInteger = function(value) {
      return parseInt(value, 10);
    };
    var parseBigInteger = function(value) {
      var valStr = String(value);
      if (/^\d+$/.test(valStr)) {
        return valStr;
      }
      return value;
    };
    var parseJsonArray = function(value) {
      if (!value) {
        return null;
      }
      return array.parse(value, allowNull(JSON.parse));
    };
    var parsePoint = function(value) {
      if (value[0] !== "(") {
        return null;
      }
      value = value.substring(1, value.length - 1).split(",");
      return {
        x: parseFloat(value[0]),
        y: parseFloat(value[1])
      };
    };
    var parseCircle = function(value) {
      if (value[0] !== "<" && value[1] !== "(") {
        return null;
      }
      var point2 = "(";
      var radius = "";
      var pointParsed = false;
      for (var i = 2; i < value.length - 1; i++) {
        if (!pointParsed) {
          point2 += value[i];
        }
        if (value[i] === ")") {
          pointParsed = true;
          continue;
        } else if (!pointParsed) {
          continue;
        }
        if (value[i] === ",") {
          continue;
        }
        radius += value[i];
      }
      var result = parsePoint(point2);
      result.radius = parseFloat(radius);
      return result;
    };
    var init = function(register) {
      register(20, parseBigInteger);
      register(21, parseInteger);
      register(23, parseInteger);
      register(26, parseInteger);
      register(700, parseFloat);
      register(701, parseFloat);
      register(16, parseBool);
      register(1082, parseDate);
      register(1114, parseDate);
      register(1184, parseDate);
      register(600, parsePoint);
      register(651, parseStringArray);
      register(718, parseCircle);
      register(1e3, parseBoolArray);
      register(1001, parseByteAArray);
      register(1005, parseIntegerArray);
      register(1007, parseIntegerArray);
      register(1028, parseIntegerArray);
      register(1016, parseBigIntegerArray);
      register(1017, parsePointArray);
      register(1021, parseFloatArray);
      register(1022, parseFloatArray);
      register(1231, parseFloatArray);
      register(1014, parseStringArray);
      register(1015, parseStringArray);
      register(1008, parseStringArray);
      register(1009, parseStringArray);
      register(1040, parseStringArray);
      register(1041, parseStringArray);
      register(1115, parseDateArray);
      register(1182, parseDateArray);
      register(1185, parseDateArray);
      register(1186, parseInterval);
      register(1187, parseIntervalArray);
      register(17, parseByteA);
      register(114, JSON.parse.bind(JSON));
      register(3802, JSON.parse.bind(JSON));
      register(199, parseJsonArray);
      register(3807, parseJsonArray);
      register(3907, parseStringArray);
      register(2951, parseStringArray);
      register(791, parseStringArray);
      register(1183, parseStringArray);
      register(1270, parseStringArray);
    };
    module.exports = {
      init
    };
  }
});

// node_modules/.pnpm/pg-int8@1.0.1/node_modules/pg-int8/index.js
var require_pg_int8 = __commonJS({
  "node_modules/.pnpm/pg-int8@1.0.1/node_modules/pg-int8/index.js"(exports, module) {
    "use strict";
    var BASE = 1e6;
    function readInt8(buffer) {
      var high = buffer.readInt32BE(0);
      var low = buffer.readUInt32BE(4);
      var sign = "";
      if (high < 0) {
        high = ~high + (low === 0);
        low = ~low + 1 >>> 0;
        sign = "-";
      }
      var result = "";
      var carry;
      var t;
      var digits;
      var pad;
      var l;
      var i;
      {
        carry = high % BASE;
        high = high / BASE >>> 0;
        t = 4294967296 * carry + low;
        low = t / BASE >>> 0;
        digits = "" + (t - BASE * low);
        if (low === 0 && high === 0) {
          return sign + digits + result;
        }
        pad = "";
        l = 6 - digits.length;
        for (i = 0; i < l; i++) {
          pad += "0";
        }
        result = pad + digits + result;
      }
      {
        carry = high % BASE;
        high = high / BASE >>> 0;
        t = 4294967296 * carry + low;
        low = t / BASE >>> 0;
        digits = "" + (t - BASE * low);
        if (low === 0 && high === 0) {
          return sign + digits + result;
        }
        pad = "";
        l = 6 - digits.length;
        for (i = 0; i < l; i++) {
          pad += "0";
        }
        result = pad + digits + result;
      }
      {
        carry = high % BASE;
        high = high / BASE >>> 0;
        t = 4294967296 * carry + low;
        low = t / BASE >>> 0;
        digits = "" + (t - BASE * low);
        if (low === 0 && high === 0) {
          return sign + digits + result;
        }
        pad = "";
        l = 6 - digits.length;
        for (i = 0; i < l; i++) {
          pad += "0";
        }
        result = pad + digits + result;
      }
      {
        carry = high % BASE;
        t = 4294967296 * carry + low;
        digits = "" + t % BASE;
        return sign + digits + result;
      }
    }
    module.exports = readInt8;
  }
});

// node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/binaryParsers.js
var require_binaryParsers = __commonJS({
  "node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/binaryParsers.js"(exports, module) {
    var parseInt64 = require_pg_int8();
    var parseBits = function(data, bits, offset, invert, callback) {
      offset = offset || 0;
      invert = invert || false;
      callback = callback || function(lastValue, newValue, bits2) {
        return lastValue * Math.pow(2, bits2) + newValue;
      };
      var offsetBytes = offset >> 3;
      var inv = function(value) {
        if (invert) {
          return ~value & 255;
        }
        return value;
      };
      var mask = 255;
      var firstBits = 8 - offset % 8;
      if (bits < firstBits) {
        mask = 255 << 8 - bits & 255;
        firstBits = bits;
      }
      if (offset) {
        mask = mask >> offset % 8;
      }
      var result = 0;
      if (offset % 8 + bits >= 8) {
        result = callback(0, inv(data[offsetBytes]) & mask, firstBits);
      }
      var bytes = bits + offset >> 3;
      for (var i = offsetBytes + 1; i < bytes; i++) {
        result = callback(result, inv(data[i]), 8);
      }
      var lastBits = (bits + offset) % 8;
      if (lastBits > 0) {
        result = callback(result, inv(data[bytes]) >> 8 - lastBits, lastBits);
      }
      return result;
    };
    var parseFloatFromBits = function(data, precisionBits, exponentBits) {
      var bias = Math.pow(2, exponentBits - 1) - 1;
      var sign = parseBits(data, 1);
      var exponent = parseBits(data, exponentBits, 1);
      if (exponent === 0) {
        return 0;
      }
      var precisionBitsCounter = 1;
      var parsePrecisionBits = function(lastValue, newValue, bits) {
        if (lastValue === 0) {
          lastValue = 1;
        }
        for (var i = 1; i <= bits; i++) {
          precisionBitsCounter /= 2;
          if ((newValue & 1 << bits - i) > 0) {
            lastValue += precisionBitsCounter;
          }
        }
        return lastValue;
      };
      var mantissa = parseBits(data, precisionBits, exponentBits + 1, false, parsePrecisionBits);
      if (exponent == Math.pow(2, exponentBits + 1) - 1) {
        if (mantissa === 0) {
          return sign === 0 ? Infinity : -Infinity;
        }
        return NaN;
      }
      return (sign === 0 ? 1 : -1) * Math.pow(2, exponent - bias) * mantissa;
    };
    var parseInt16 = function(value) {
      if (parseBits(value, 1) == 1) {
        return -1 * (parseBits(value, 15, 1, true) + 1);
      }
      return parseBits(value, 15, 1);
    };
    var parseInt32 = function(value) {
      if (parseBits(value, 1) == 1) {
        return -1 * (parseBits(value, 31, 1, true) + 1);
      }
      return parseBits(value, 31, 1);
    };
    var parseFloat32 = function(value) {
      return parseFloatFromBits(value, 23, 8);
    };
    var parseFloat64 = function(value) {
      return parseFloatFromBits(value, 52, 11);
    };
    var parseNumeric = function(value) {
      var sign = parseBits(value, 16, 32);
      if (sign == 49152) {
        return NaN;
      }
      var weight = Math.pow(1e4, parseBits(value, 16, 16));
      var result = 0;
      var digits = [];
      var ndigits = parseBits(value, 16);
      for (var i = 0; i < ndigits; i++) {
        result += parseBits(value, 16, 64 + 16 * i) * weight;
        weight /= 1e4;
      }
      var scale = Math.pow(10, parseBits(value, 16, 48));
      return (sign === 0 ? 1 : -1) * Math.round(result * scale) / scale;
    };
    var parseDate = function(isUTC, value) {
      var sign = parseBits(value, 1);
      var rawValue = parseBits(value, 63, 1);
      var result = new Date((sign === 0 ? 1 : -1) * rawValue / 1e3 + 9466848e5);
      if (!isUTC) {
        result.setTime(result.getTime() + result.getTimezoneOffset() * 6e4);
      }
      result.usec = rawValue % 1e3;
      result.getMicroSeconds = function() {
        return this.usec;
      };
      result.setMicroSeconds = function(value2) {
        this.usec = value2;
      };
      result.getUTCMicroSeconds = function() {
        return this.usec;
      };
      return result;
    };
    var parseArray = function(value) {
      var dim = parseBits(value, 32);
      var flags = parseBits(value, 32, 32);
      var elementType = parseBits(value, 32, 64);
      var offset = 96;
      var dims = [];
      for (var i = 0; i < dim; i++) {
        dims[i] = parseBits(value, 32, offset);
        offset += 32;
        offset += 32;
      }
      var parseElement = function(elementType2) {
        var length = parseBits(value, 32, offset);
        offset += 32;
        if (length == 4294967295) {
          return null;
        }
        var result;
        if (elementType2 == 23 || elementType2 == 20) {
          result = parseBits(value, length * 8, offset);
          offset += length * 8;
          return result;
        } else if (elementType2 == 25) {
          result = value.toString(this.encoding, offset >> 3, (offset += length << 3) >> 3);
          return result;
        } else {
          console.log("ERROR: ElementType not implemented: " + elementType2);
        }
      };
      var parse = function(dimension, elementType2) {
        var array = [];
        var i2;
        if (dimension.length > 1) {
          var count = dimension.shift();
          for (i2 = 0; i2 < count; i2++) {
            array[i2] = parse(dimension, elementType2);
          }
          dimension.unshift(count);
        } else {
          for (i2 = 0; i2 < dimension[0]; i2++) {
            array[i2] = parseElement(elementType2);
          }
        }
        return array;
      };
      return parse(dims, elementType);
    };
    var parseText = function(value) {
      return value.toString("utf8");
    };
    var parseBool = function(value) {
      if (value === null) return null;
      return parseBits(value, 8) > 0;
    };
    var init = function(register) {
      register(20, parseInt64);
      register(21, parseInt16);
      register(23, parseInt32);
      register(26, parseInt32);
      register(1700, parseNumeric);
      register(700, parseFloat32);
      register(701, parseFloat64);
      register(16, parseBool);
      register(1114, parseDate.bind(null, false));
      register(1184, parseDate.bind(null, true));
      register(1e3, parseArray);
      register(1007, parseArray);
      register(1016, parseArray);
      register(1008, parseArray);
      register(1009, parseArray);
      register(25, parseText);
    };
    module.exports = {
      init
    };
  }
});

// node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/builtins.js
var require_builtins = __commonJS({
  "node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/lib/builtins.js"(exports, module) {
    module.exports = {
      BOOL: 16,
      BYTEA: 17,
      CHAR: 18,
      INT8: 20,
      INT2: 21,
      INT4: 23,
      REGPROC: 24,
      TEXT: 25,
      OID: 26,
      TID: 27,
      XID: 28,
      CID: 29,
      JSON: 114,
      XML: 142,
      PG_NODE_TREE: 194,
      SMGR: 210,
      PATH: 602,
      POLYGON: 604,
      CIDR: 650,
      FLOAT4: 700,
      FLOAT8: 701,
      ABSTIME: 702,
      RELTIME: 703,
      TINTERVAL: 704,
      CIRCLE: 718,
      MACADDR8: 774,
      MONEY: 790,
      MACADDR: 829,
      INET: 869,
      ACLITEM: 1033,
      BPCHAR: 1042,
      VARCHAR: 1043,
      DATE: 1082,
      TIME: 1083,
      TIMESTAMP: 1114,
      TIMESTAMPTZ: 1184,
      INTERVAL: 1186,
      TIMETZ: 1266,
      BIT: 1560,
      VARBIT: 1562,
      NUMERIC: 1700,
      REFCURSOR: 1790,
      REGPROCEDURE: 2202,
      REGOPER: 2203,
      REGOPERATOR: 2204,
      REGCLASS: 2205,
      REGTYPE: 2206,
      UUID: 2950,
      TXID_SNAPSHOT: 2970,
      PG_LSN: 3220,
      PG_NDISTINCT: 3361,
      PG_DEPENDENCIES: 3402,
      TSVECTOR: 3614,
      TSQUERY: 3615,
      GTSVECTOR: 3642,
      REGCONFIG: 3734,
      REGDICTIONARY: 3769,
      JSONB: 3802,
      REGNAMESPACE: 4089,
      REGROLE: 4096
    };
  }
});

// node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/index.js
var require_pg_types = __commonJS({
  "node_modules/.pnpm/pg-types@2.2.0/node_modules/pg-types/index.js"(exports) {
    var textParsers = require_textParsers();
    var binaryParsers = require_binaryParsers();
    var arrayParser = require_arrayParser();
    var builtinTypes = require_builtins();
    exports.getTypeParser = getTypeParser;
    exports.setTypeParser = setTypeParser;
    exports.arrayParser = arrayParser;
    exports.builtins = builtinTypes;
    var typeParsers = {
      text: {},
      binary: {}
    };
    function noParse(val) {
      return String(val);
    }
    function getTypeParser(oid, format) {
      format = format || "text";
      if (!typeParsers[format]) {
        return noParse;
      }
      return typeParsers[format][oid] || noParse;
    }
    function setTypeParser(oid, format, parseFn) {
      if (typeof format == "function") {
        parseFn = format;
        format = "text";
      }
      typeParsers[format][oid] = parseFn;
    }
    textParsers.init(function(oid, converter) {
      typeParsers.text[oid] = converter;
    });
    binaryParsers.init(function(oid, converter) {
      typeParsers.binary[oid] = converter;
    });
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/defaults.js
var require_defaults = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/defaults.js"(exports, module) {
    "use strict";
    module.exports = {
      // database host. defaults to localhost
      host: "localhost",
      // database user's name
      user: process.platform === "win32" ? process.env.USERNAME : process.env.USER,
      // name of database to connect
      database: void 0,
      // database user's password
      password: null,
      // a Postgres connection string to be used instead of setting individual connection items
      // NOTE:  Setting this value will cause it to override any other value (such as database or user) defined
      // in the defaults object.
      connectionString: void 0,
      // database port
      port: 5432,
      // number of rows to return at a time from a prepared statement's
      // portal. 0 will return all rows at once
      rows: 0,
      // binary result mode
      binary: false,
      // Connection pool options - see https://github.com/brianc/node-pg-pool
      // number of connections to use in connection pool
      // 0 will disable connection pooling
      max: 10,
      // max milliseconds a client can go unused before it is removed
      // from the pool and destroyed
      idleTimeoutMillis: 3e4,
      client_encoding: "",
      ssl: false,
      application_name: void 0,
      fallback_application_name: void 0,
      options: void 0,
      parseInputDatesAsUTC: false,
      // max milliseconds any query using this connection will execute for before timing out in error.
      // false=unlimited
      statement_timeout: false,
      // Abort any statement that waits longer than the specified duration in milliseconds while attempting to acquire a lock.
      // false=unlimited
      lock_timeout: false,
      // Terminate any session with an open transaction that has been idle for longer than the specified duration in milliseconds
      // false=unlimited
      idle_in_transaction_session_timeout: false,
      // max milliseconds to wait for query to complete (client side)
      query_timeout: false,
      connect_timeout: 0,
      keepalives: 1,
      keepalives_idle: 0
    };
    var pgTypes = require_pg_types();
    var parseBigInteger = pgTypes.getTypeParser(20, "text");
    var parseBigIntegerArray = pgTypes.getTypeParser(1016, "text");
    module.exports.__defineSetter__("parseInt8", function(val) {
      pgTypes.setTypeParser(20, "text", val ? pgTypes.getTypeParser(23, "text") : parseBigInteger);
      pgTypes.setTypeParser(1016, "text", val ? pgTypes.getTypeParser(1007, "text") : parseBigIntegerArray);
    });
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/utils.js
var require_utils = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/utils.js"(exports, module) {
    "use strict";
    var defaults2 = require_defaults();
    var util2 = __require("util");
    var { isDate } = util2.types || util2;
    function escapeElement(elementRepresentation) {
      const escaped = elementRepresentation.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      return '"' + escaped + '"';
    }
    function arrayString(val) {
      let result = "{";
      for (let i = 0; i < val.length; i++) {
        if (i > 0) {
          result = result + ",";
        }
        if (val[i] === null || typeof val[i] === "undefined") {
          result = result + "NULL";
        } else if (Array.isArray(val[i])) {
          result = result + arrayString(val[i]);
        } else if (ArrayBuffer.isView(val[i])) {
          let item = val[i];
          if (!(item instanceof Buffer)) {
            const buf = Buffer.from(item.buffer, item.byteOffset, item.byteLength);
            if (buf.length === item.byteLength) {
              item = buf;
            } else {
              item = buf.slice(item.byteOffset, item.byteOffset + item.byteLength);
            }
          }
          result += "\\\\x" + item.toString("hex");
        } else {
          result += escapeElement(prepareValue(val[i]));
        }
      }
      result = result + "}";
      return result;
    }
    var prepareValue = function(val, seen) {
      if (val == null) {
        return null;
      }
      if (typeof val === "object") {
        if (val instanceof Buffer) {
          return val;
        }
        if (ArrayBuffer.isView(val)) {
          const buf = Buffer.from(val.buffer, val.byteOffset, val.byteLength);
          if (buf.length === val.byteLength) {
            return buf;
          }
          return buf.slice(val.byteOffset, val.byteOffset + val.byteLength);
        }
        if (isDate(val)) {
          if (defaults2.parseInputDatesAsUTC) {
            return dateToStringUTC(val);
          } else {
            return dateToString(val);
          }
        }
        if (Array.isArray(val)) {
          return arrayString(val);
        }
        return prepareObject(val, seen);
      }
      return val.toString();
    };
    function prepareObject(val, seen) {
      if (val && typeof val.toPostgres === "function") {
        seen = seen || [];
        if (seen.indexOf(val) !== -1) {
          throw new Error('circular reference detected while preparing "' + val + '" for query');
        }
        seen.push(val);
        return prepareValue(val.toPostgres(prepareValue), seen);
      }
      return JSON.stringify(val);
    }
    function dateToString(date2) {
      let offset = -date2.getTimezoneOffset();
      let year = date2.getFullYear();
      const isBCYear = year < 1;
      if (isBCYear) year = Math.abs(year) + 1;
      let ret = String(year).padStart(4, "0") + "-" + String(date2.getMonth() + 1).padStart(2, "0") + "-" + String(date2.getDate()).padStart(2, "0") + "T" + String(date2.getHours()).padStart(2, "0") + ":" + String(date2.getMinutes()).padStart(2, "0") + ":" + String(date2.getSeconds()).padStart(2, "0") + "." + String(date2.getMilliseconds()).padStart(3, "0");
      if (offset < 0) {
        ret += "-";
        offset *= -1;
      } else {
        ret += "+";
      }
      ret += String(Math.floor(offset / 60)).padStart(2, "0") + ":" + String(offset % 60).padStart(2, "0");
      if (isBCYear) ret += " BC";
      return ret;
    }
    function dateToStringUTC(date2) {
      let year = date2.getUTCFullYear();
      const isBCYear = year < 1;
      if (isBCYear) year = Math.abs(year) + 1;
      let ret = String(year).padStart(4, "0") + "-" + String(date2.getUTCMonth() + 1).padStart(2, "0") + "-" + String(date2.getUTCDate()).padStart(2, "0") + "T" + String(date2.getUTCHours()).padStart(2, "0") + ":" + String(date2.getUTCMinutes()).padStart(2, "0") + ":" + String(date2.getUTCSeconds()).padStart(2, "0") + "." + String(date2.getUTCMilliseconds()).padStart(3, "0");
      ret += "+00:00";
      if (isBCYear) ret += " BC";
      return ret;
    }
    function normalizeQueryConfig(config, values, callback) {
      config = typeof config === "string" ? { text: config } : config;
      if (values) {
        if (typeof values === "function") {
          config.callback = values;
        } else {
          config.values = values;
        }
      }
      if (callback) {
        config.callback = callback;
      }
      return config;
    }
    var escapeIdentifier2 = function(str) {
      return '"' + str.replace(/"/g, '""') + '"';
    };
    var escapeLiteral2 = function(str) {
      let hasBackslash = false;
      let escaped = "'";
      if (str == null) {
        return "''";
      }
      if (typeof str !== "string") {
        return "''";
      }
      for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (c === "'") {
          escaped += c + c;
        } else if (c === "\\") {
          escaped += c + c;
          hasBackslash = true;
        } else {
          escaped += c;
        }
      }
      escaped += "'";
      if (hasBackslash === true) {
        escaped = " E" + escaped;
      }
      return escaped;
    };
    module.exports = {
      prepareValue: function prepareValueWrapper(value) {
        return prepareValue(value);
      },
      normalizeQueryConfig,
      escapeIdentifier: escapeIdentifier2,
      escapeLiteral: escapeLiteral2
    };
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/utils-legacy.js
var require_utils_legacy = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/utils-legacy.js"(exports, module) {
    "use strict";
    var nodeCrypto = __require("crypto");
    function md5(string) {
      return nodeCrypto.createHash("md5").update(string, "utf-8").digest("hex");
    }
    function postgresMd5PasswordHash(user, password, salt) {
      const inner = md5(password + user);
      const outer = md5(Buffer.concat([Buffer.from(inner), salt]));
      return "md5" + outer;
    }
    function sha256(text2) {
      return nodeCrypto.createHash("sha256").update(text2).digest();
    }
    function hashByName(hashName, text2) {
      hashName = hashName.replace(/(\D)-/, "$1");
      return nodeCrypto.createHash(hashName).update(text2).digest();
    }
    function hmacSha256(key, msg) {
      return nodeCrypto.createHmac("sha256", key).update(msg).digest();
    }
    async function deriveKey(password, salt, iterations) {
      return nodeCrypto.pbkdf2Sync(password, salt, iterations, 32, "sha256");
    }
    module.exports = {
      postgresMd5PasswordHash,
      randomBytes: nodeCrypto.randomBytes,
      deriveKey,
      sha256,
      hashByName,
      hmacSha256,
      md5
    };
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/utils-webcrypto.js
var require_utils_webcrypto = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/utils-webcrypto.js"(exports, module) {
    var nodeCrypto = __require("crypto");
    module.exports = {
      postgresMd5PasswordHash,
      randomBytes: randomBytes3,
      deriveKey,
      sha256,
      hashByName,
      hmacSha256,
      md5
    };
    var webCrypto = nodeCrypto.webcrypto || globalThis.crypto;
    var subtleCrypto = webCrypto.subtle;
    var textEncoder = new TextEncoder();
    function randomBytes3(length) {
      return webCrypto.getRandomValues(Buffer.alloc(length));
    }
    async function md5(string) {
      try {
        return nodeCrypto.createHash("md5").update(string, "utf-8").digest("hex");
      } catch (e) {
        const data = typeof string === "string" ? textEncoder.encode(string) : string;
        const hash = await subtleCrypto.digest("MD5", data);
        return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    }
    async function postgresMd5PasswordHash(user, password, salt) {
      const inner = await md5(password + user);
      const outer = await md5(Buffer.concat([Buffer.from(inner), salt]));
      return "md5" + outer;
    }
    async function sha256(text2) {
      return await subtleCrypto.digest("SHA-256", text2);
    }
    async function hashByName(hashName, text2) {
      return await subtleCrypto.digest(hashName, text2);
    }
    async function hmacSha256(keyBuffer, msg) {
      const key = await subtleCrypto.importKey("raw", keyBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      return await subtleCrypto.sign("HMAC", key, textEncoder.encode(msg));
    }
    async function deriveKey(password, salt, iterations) {
      const key = await subtleCrypto.importKey("raw", textEncoder.encode(password), "PBKDF2", false, ["deriveBits"]);
      const params = { name: "PBKDF2", hash: "SHA-256", salt, iterations };
      return await subtleCrypto.deriveBits(params, key, 32 * 8, ["deriveBits"]);
    }
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/utils.js
var require_utils2 = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/utils.js"(exports, module) {
    "use strict";
    var useLegacyCrypto = parseInt(process.versions && process.versions.node && process.versions.node.split(".")[0]) < 15;
    if (useLegacyCrypto) {
      module.exports = require_utils_legacy();
    } else {
      module.exports = require_utils_webcrypto();
    }
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/cert-signatures.js
var require_cert_signatures = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/cert-signatures.js"(exports, module) {
    function x509Error(msg, cert) {
      return new Error("SASL channel binding: " + msg + " when parsing public certificate " + cert.toString("base64"));
    }
    function readASN1Length(data, index2) {
      let length = data[index2++];
      if (length < 128) return { length, index: index2 };
      const lengthBytes = length & 127;
      if (lengthBytes > 4) throw x509Error("bad length", data);
      length = 0;
      for (let i = 0; i < lengthBytes; i++) {
        length = length << 8 | data[index2++];
      }
      return { length, index: index2 };
    }
    function readASN1OID(data, index2) {
      if (data[index2++] !== 6) throw x509Error("non-OID data", data);
      const { length: OIDLength, index: indexAfterOIDLength } = readASN1Length(data, index2);
      index2 = indexAfterOIDLength;
      const lastIndex = index2 + OIDLength;
      const byte1 = data[index2++];
      let oid = (byte1 / 40 >> 0) + "." + byte1 % 40;
      while (index2 < lastIndex) {
        let value = 0;
        while (index2 < lastIndex) {
          const nextByte = data[index2++];
          value = value << 7 | nextByte & 127;
          if (nextByte < 128) break;
        }
        oid += "." + value;
      }
      return { oid, index: index2 };
    }
    function expectASN1Seq(data, index2) {
      if (data[index2++] !== 48) throw x509Error("non-sequence data", data);
      return readASN1Length(data, index2);
    }
    function signatureAlgorithmHashFromCertificate(data, index2) {
      if (index2 === void 0) index2 = 0;
      index2 = expectASN1Seq(data, index2).index;
      const { length: certInfoLength, index: indexAfterCertInfoLength } = expectASN1Seq(data, index2);
      index2 = indexAfterCertInfoLength + certInfoLength;
      index2 = expectASN1Seq(data, index2).index;
      const { oid, index: indexAfterOID } = readASN1OID(data, index2);
      switch (oid) {
        // RSA
        case "1.2.840.113549.1.1.4":
          return "MD5";
        case "1.2.840.113549.1.1.5":
          return "SHA-1";
        case "1.2.840.113549.1.1.11":
          return "SHA-256";
        case "1.2.840.113549.1.1.12":
          return "SHA-384";
        case "1.2.840.113549.1.1.13":
          return "SHA-512";
        case "1.2.840.113549.1.1.14":
          return "SHA-224";
        case "1.2.840.113549.1.1.15":
          return "SHA512-224";
        case "1.2.840.113549.1.1.16":
          return "SHA512-256";
        // ECDSA
        case "1.2.840.10045.4.1":
          return "SHA-1";
        case "1.2.840.10045.4.3.1":
          return "SHA-224";
        case "1.2.840.10045.4.3.2":
          return "SHA-256";
        case "1.2.840.10045.4.3.3":
          return "SHA-384";
        case "1.2.840.10045.4.3.4":
          return "SHA-512";
        // RSASSA-PSS: hash is indicated separately
        case "1.2.840.113549.1.1.10": {
          index2 = indexAfterOID;
          index2 = expectASN1Seq(data, index2).index;
          if (data[index2++] !== 160) throw x509Error("non-tag data", data);
          index2 = readASN1Length(data, index2).index;
          index2 = expectASN1Seq(data, index2).index;
          const { oid: hashOID } = readASN1OID(data, index2);
          switch (hashOID) {
            // standalone hash OIDs
            case "1.2.840.113549.2.5":
              return "MD5";
            case "1.3.14.3.2.26":
              return "SHA-1";
            case "2.16.840.1.101.3.4.2.1":
              return "SHA-256";
            case "2.16.840.1.101.3.4.2.2":
              return "SHA-384";
            case "2.16.840.1.101.3.4.2.3":
              return "SHA-512";
          }
          throw x509Error("unknown hash OID " + hashOID, data);
        }
        // Ed25519 -- see https: return//github.com/openssl/openssl/issues/15477
        case "1.3.101.110":
        case "1.3.101.112":
          return "SHA-512";
        // Ed448 -- still not in pg 17.2 (if supported, digest would be SHAKE256 x 64 bytes)
        case "1.3.101.111":
        case "1.3.101.113":
          throw x509Error("Ed448 certificate channel binding is not currently supported by Postgres");
      }
      throw x509Error("unknown OID " + oid, data);
    }
    module.exports = { signatureAlgorithmHashFromCertificate };
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/sasl.js
var require_sasl = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/crypto/sasl.js"(exports, module) {
    "use strict";
    var crypto2 = require_utils2();
    var { signatureAlgorithmHashFromCertificate } = require_cert_signatures();
    function startSession(mechanisms, stream) {
      const candidates = ["SCRAM-SHA-256"];
      if (stream) candidates.unshift("SCRAM-SHA-256-PLUS");
      const mechanism = candidates.find((candidate) => mechanisms.includes(candidate));
      if (!mechanism) {
        throw new Error("SASL: Only mechanism(s) " + candidates.join(" and ") + " are supported");
      }
      if (mechanism === "SCRAM-SHA-256-PLUS" && typeof stream.getPeerCertificate !== "function") {
        throw new Error("SASL: Mechanism SCRAM-SHA-256-PLUS requires a certificate");
      }
      const clientNonce = crypto2.randomBytes(18).toString("base64");
      const gs2Header = mechanism === "SCRAM-SHA-256-PLUS" ? "p=tls-server-end-point" : stream ? "y" : "n";
      return {
        mechanism,
        clientNonce,
        response: gs2Header + ",,n=*,r=" + clientNonce,
        message: "SASLInitialResponse"
      };
    }
    async function continueSession(session, password, serverData, stream) {
      if (session.message !== "SASLInitialResponse") {
        throw new Error("SASL: Last message was not SASLInitialResponse");
      }
      if (typeof password !== "string") {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string");
      }
      if (password === "") {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a non-empty string");
      }
      if (typeof serverData !== "string") {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: serverData must be a string");
      }
      const sv = parseServerFirstMessage(serverData);
      if (!sv.nonce.startsWith(session.clientNonce)) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: server nonce does not start with client nonce");
      } else if (sv.nonce.length === session.clientNonce.length) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: server nonce is too short");
      }
      const clientFirstMessageBare = "n=*,r=" + session.clientNonce;
      const serverFirstMessage = "r=" + sv.nonce + ",s=" + sv.salt + ",i=" + sv.iteration;
      let channelBinding = stream ? "eSws" : "biws";
      if (session.mechanism === "SCRAM-SHA-256-PLUS") {
        const peerCert = stream.getPeerCertificate().raw;
        let hashName = signatureAlgorithmHashFromCertificate(peerCert);
        if (hashName === "MD5" || hashName === "SHA-1") hashName = "SHA-256";
        const certHash = await crypto2.hashByName(hashName, peerCert);
        const bindingData = Buffer.concat([Buffer.from("p=tls-server-end-point,,"), Buffer.from(certHash)]);
        channelBinding = bindingData.toString("base64");
      }
      const clientFinalMessageWithoutProof = "c=" + channelBinding + ",r=" + sv.nonce;
      const authMessage = clientFirstMessageBare + "," + serverFirstMessage + "," + clientFinalMessageWithoutProof;
      const saltBytes = Buffer.from(sv.salt, "base64");
      const saltedPassword = await crypto2.deriveKey(password, saltBytes, sv.iteration);
      const clientKey = await crypto2.hmacSha256(saltedPassword, "Client Key");
      const storedKey = await crypto2.sha256(clientKey);
      const clientSignature = await crypto2.hmacSha256(storedKey, authMessage);
      const clientProof = xorBuffers(Buffer.from(clientKey), Buffer.from(clientSignature)).toString("base64");
      const serverKey = await crypto2.hmacSha256(saltedPassword, "Server Key");
      const serverSignatureBytes = await crypto2.hmacSha256(serverKey, authMessage);
      session.message = "SASLResponse";
      session.serverSignature = Buffer.from(serverSignatureBytes).toString("base64");
      session.response = clientFinalMessageWithoutProof + ",p=" + clientProof;
    }
    function finalizeSession(session, serverData) {
      if (session.message !== "SASLResponse") {
        throw new Error("SASL: Last message was not SASLResponse");
      }
      if (typeof serverData !== "string") {
        throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: serverData must be a string");
      }
      const { serverSignature } = parseServerFinalMessage(serverData);
      if (serverSignature !== session.serverSignature) {
        throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature does not match");
      }
    }
    function isPrintableChars(text2) {
      if (typeof text2 !== "string") {
        throw new TypeError("SASL: text must be a string");
      }
      return text2.split("").map((_, i) => text2.charCodeAt(i)).every((c) => c >= 33 && c <= 43 || c >= 45 && c <= 126);
    }
    function isBase64(text2) {
      return /^(?:[a-zA-Z0-9+/]{4})*(?:[a-zA-Z0-9+/]{2}==|[a-zA-Z0-9+/]{3}=)?$/.test(text2);
    }
    function parseAttributePairs(text2) {
      if (typeof text2 !== "string") {
        throw new TypeError("SASL: attribute pairs text must be a string");
      }
      return new Map(
        text2.split(",").map((attrValue) => {
          if (!/^.=/.test(attrValue)) {
            throw new Error("SASL: Invalid attribute pair entry");
          }
          const name = attrValue[0];
          const value = attrValue.substring(2);
          return [name, value];
        })
      );
    }
    function parseServerFirstMessage(data) {
      const attrPairs = parseAttributePairs(data);
      const nonce = attrPairs.get("r");
      if (!nonce) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: nonce missing");
      } else if (!isPrintableChars(nonce)) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: nonce must only contain printable characters");
      }
      const salt = attrPairs.get("s");
      if (!salt) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: salt missing");
      } else if (!isBase64(salt)) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: salt must be base64");
      }
      const iterationText = attrPairs.get("i");
      if (!iterationText) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: iteration missing");
      } else if (!/^[1-9][0-9]*$/.test(iterationText)) {
        throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: invalid iteration count");
      }
      const iteration = parseInt(iterationText, 10);
      return {
        nonce,
        salt,
        iteration
      };
    }
    function parseServerFinalMessage(serverData) {
      const attrPairs = parseAttributePairs(serverData);
      const serverSignature = attrPairs.get("v");
      if (!serverSignature) {
        throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature is missing");
      } else if (!isBase64(serverSignature)) {
        throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature must be base64");
      }
      return {
        serverSignature
      };
    }
    function xorBuffers(a, b) {
      if (!Buffer.isBuffer(a)) {
        throw new TypeError("first argument must be a Buffer");
      }
      if (!Buffer.isBuffer(b)) {
        throw new TypeError("second argument must be a Buffer");
      }
      if (a.length !== b.length) {
        throw new Error("Buffer lengths must match");
      }
      if (a.length === 0) {
        throw new Error("Buffers cannot be empty");
      }
      return Buffer.from(a.map((_, i) => a[i] ^ b[i]));
    }
    module.exports = {
      startSession,
      continueSession,
      finalizeSession
    };
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/type-overrides.js
var require_type_overrides = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/type-overrides.js"(exports, module) {
    "use strict";
    var types3 = require_pg_types();
    function TypeOverrides2(userTypes) {
      this._types = userTypes || types3;
      this.text = {};
      this.binary = {};
    }
    TypeOverrides2.prototype.getOverrides = function(format) {
      switch (format) {
        case "text":
          return this.text;
        case "binary":
          return this.binary;
        default:
          return {};
      }
    };
    TypeOverrides2.prototype.setTypeParser = function(oid, format, parseFn) {
      if (typeof format === "function") {
        parseFn = format;
        format = "text";
      }
      this.getOverrides(format)[oid] = parseFn;
    };
    TypeOverrides2.prototype.getTypeParser = function(oid, format) {
      format = format || "text";
      return this.getOverrides(format)[oid] || this._types.getTypeParser(oid, format);
    };
    module.exports = TypeOverrides2;
  }
});

// node_modules/.pnpm/pg-connection-string@2.14.1/node_modules/pg-connection-string/index.js
var require_pg_connection_string = __commonJS({
  "node_modules/.pnpm/pg-connection-string@2.14.1/node_modules/pg-connection-string/index.js"(exports, module) {
    "use strict";
    function parse(str, options = {}) {
      if (str.charAt(0) === "/") {
        const config2 = str.split(" ");
        return { host: config2[0], database: config2[1] };
      }
      const config = /* @__PURE__ */ Object.create(null);
      let result;
      let dummyHost = false;
      if (/ |%[^a-f0-9]|%[a-f0-9][^a-f0-9]/i.test(str)) {
        str = encodeURI(str).replace(/%25(\d\d)/g, "%$1");
      }
      try {
        try {
          result = new URL(str, "postgres://base");
        } catch (e) {
          result = new URL(str.replace("@/", "@___DUMMY___/"), "postgres://base");
          dummyHost = true;
        }
      } catch (err) {
        err.input && (err.input = "*****REDACTED*****");
        throw err;
      }
      for (const entry of result.searchParams.entries()) {
        config[entry[0]] = entry[1];
      }
      config.user = config.user || decodeURIComponent(result.username);
      config.password = config.password || decodeURIComponent(result.password);
      if (result.protocol == "socket:") {
        config.host = decodeURI(result.pathname);
        config.database = result.searchParams.get("db");
        config.client_encoding = result.searchParams.get("encoding");
        return config;
      }
      const hostname = (dummyHost ? "" : result.hostname).replace(/^\[(.+)\]$/, "$1");
      if (!config.host) {
        config.host = decodeURIComponent(hostname);
      } else if (hostname && /^%2f/i.test(hostname)) {
        result.pathname = hostname + result.pathname;
      }
      if (!config.port) {
        config.port = result.port;
      }
      const pathname = result.pathname.slice(1) || null;
      config.database = pathname ? decodeURI(pathname) : null;
      if (config.ssl === "true" || config.ssl === "1") {
        config.ssl = true;
      }
      if (config.ssl === "0") {
        config.ssl = false;
      }
      if (config.sslcert || config.sslkey || config.sslrootcert || config.sslmode) {
        config.ssl = {};
      }
      if (config.sslnegotiation === "direct" && config.ssl === void 0) {
        config.ssl = true;
      }
      const fs = config.sslcert || config.sslkey || config.sslrootcert ? __require("fs") : null;
      if (config.sslcert) {
        config.ssl.cert = fs.readFileSync(config.sslcert).toString();
      }
      if (config.sslkey) {
        config.ssl.key = fs.readFileSync(config.sslkey).toString();
      }
      if (config.sslrootcert) {
        config.ssl.ca = fs.readFileSync(config.sslrootcert).toString();
      }
      if (options.useLibpqCompat && config.uselibpqcompat) {
        throw new Error("Both useLibpqCompat and uselibpqcompat are set. Please use only one of them.");
      }
      if (config.uselibpqcompat === "true" || options.useLibpqCompat) {
        switch (config.sslmode) {
          case "disable": {
            config.ssl = false;
            break;
          }
          case "prefer": {
            config.ssl.rejectUnauthorized = false;
            break;
          }
          case "require": {
            if (config.sslrootcert) {
              config.ssl.checkServerIdentity = function() {
              };
            } else {
              config.ssl.rejectUnauthorized = false;
            }
            break;
          }
          case "verify-ca": {
            if (!config.ssl.ca) {
              throw new Error(
                "SECURITY WARNING: Using sslmode=verify-ca requires specifying a CA with sslrootcert. If a public CA is used, verify-ca allows connections to a server that somebody else may have registered with the CA, making you vulnerable to Man-in-the-Middle attacks. Either specify a custom CA certificate with sslrootcert parameter or use sslmode=verify-full for proper security."
              );
            }
            config.ssl.checkServerIdentity = function() {
            };
            break;
          }
          case "verify-full": {
            break;
          }
        }
      } else {
        switch (config.sslmode) {
          case "disable": {
            config.ssl = false;
            break;
          }
          case "prefer":
          case "require":
          case "verify-ca":
          case "verify-full": {
            if (config.sslmode !== "verify-full") {
              deprecatedSslModeWarning(config.sslmode);
            }
            break;
          }
          case "no-verify": {
            config.ssl.rejectUnauthorized = false;
            break;
          }
        }
      }
      return config;
    }
    function toConnectionOptions(sslConfig) {
      const connectionOptions = Object.entries(sslConfig).reduce((c, [key, value]) => {
        if (value !== void 0 && value !== null) {
          c[key] = value;
        }
        return c;
      }, /* @__PURE__ */ Object.create(null));
      return connectionOptions;
    }
    function toClientConfig(config) {
      const poolConfig = Object.entries(config).reduce((c, [key, value]) => {
        if (key === "ssl") {
          const sslConfig = value;
          if (typeof sslConfig === "boolean") {
            c[key] = sslConfig;
          }
          if (typeof sslConfig === "object") {
            c[key] = toConnectionOptions(sslConfig);
          }
        } else if (value !== void 0 && value !== null) {
          if (key === "port") {
            if (value !== "") {
              const v = parseInt(value, 10);
              if (isNaN(v)) {
                throw new Error(`Invalid ${key}: ${value}`);
              }
              c[key] = v;
            }
          } else {
            c[key] = value;
          }
        }
        return c;
      }, /* @__PURE__ */ Object.create(null));
      return poolConfig;
    }
    function parseIntoClientConfig(str) {
      return toClientConfig(parse(str));
    }
    function deprecatedSslModeWarning(sslmode) {
      if (!deprecatedSslModeWarning.warned && typeof process !== "undefined" && process.emitWarning) {
        deprecatedSslModeWarning.warned = true;
        process.emitWarning(`SECURITY WARNING: The SSL modes 'prefer', 'require', and 'verify-ca' are treated as aliases for 'verify-full'.
In the next major version (pg-connection-string v3.0.0 and pg v9.0.0), these modes will adopt standard libpq semantics, which have weaker security guarantees.

To prepare for this change:
- If you want the current behavior, explicitly use 'sslmode=verify-full'
- If you want libpq compatibility now, use 'uselibpqcompat=true&sslmode=${sslmode}'

See https://www.postgresql.org/docs/current/libpq-ssl.html for libpq SSL mode definitions.`);
      }
    }
    module.exports = parse;
    parse.parse = parse;
    parse.toClientConfig = toClientConfig;
    parse.parseIntoClientConfig = parseIntoClientConfig;
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/connection-parameters.js
var require_connection_parameters = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/connection-parameters.js"(exports, module) {
    "use strict";
    var dns = __require("dns");
    var defaults2 = require_defaults();
    var parse = require_pg_connection_string().parse;
    var val = function(key, config, envVar) {
      if (envVar === void 0) {
        envVar = process.env["PG" + key.toUpperCase()];
      } else if (envVar === false) {
      } else {
        envVar = process.env[envVar];
      }
      return config[key] || envVar || defaults2[key];
    };
    var readSSLConfigFromEnvironment = function() {
      switch (process.env.PGSSLMODE) {
        case "disable":
          return false;
        case "prefer":
        case "require":
        case "verify-ca":
        case "verify-full":
          return true;
        case "no-verify":
          return { rejectUnauthorized: false };
      }
      return defaults2.ssl;
    };
    var quoteParamValue = function(value) {
      return "'" + ("" + value).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
    };
    var add = function(params, config, paramName) {
      const value = config[paramName];
      if (value !== void 0 && value !== null) {
        params.push(paramName + "=" + quoteParamValue(value));
      }
    };
    var ConnectionParameters = class {
      constructor(config) {
        config = typeof config === "string" ? parse(config) : config || {};
        if (config.connectionString) {
          config = Object.assign({}, config, parse(config.connectionString));
        }
        this.user = val("user", config);
        this.database = val("database", config);
        if (this.database === void 0) {
          this.database = this.user;
        }
        this.port = parseInt(val("port", config), 10);
        this.host = val("host", config);
        Object.defineProperty(this, "password", {
          configurable: true,
          enumerable: false,
          writable: true,
          value: val("password", config)
        });
        this.binary = val("binary", config);
        this.options = val("options", config);
        this.ssl = typeof config.ssl === "undefined" ? readSSLConfigFromEnvironment() : config.ssl;
        if (typeof this.ssl === "string") {
          if (this.ssl === "true") {
            this.ssl = true;
          }
        }
        if (this.ssl === "no-verify") {
          this.ssl = { rejectUnauthorized: false };
        }
        if (this.ssl && this.ssl.key) {
          Object.defineProperty(this.ssl, "key", {
            enumerable: false
          });
        }
        this.client_encoding = val("client_encoding", config);
        this.replication = val("replication", config);
        this.isDomainSocket = !(this.host || "").indexOf("/");
        this.application_name = val("application_name", config, "PGAPPNAME");
        this.fallback_application_name = val("fallback_application_name", config, false);
        this.statement_timeout = val("statement_timeout", config, false);
        this.lock_timeout = val("lock_timeout", config, false);
        this.idle_in_transaction_session_timeout = val("idle_in_transaction_session_timeout", config, false);
        this.query_timeout = val("query_timeout", config, false);
        if (config.connectionTimeoutMillis === void 0) {
          this.connect_timeout = process.env.PGCONNECT_TIMEOUT || 0;
        } else {
          this.connect_timeout = Math.floor(config.connectionTimeoutMillis / 1e3);
        }
        if (config.keepAlive === false) {
          this.keepalives = 0;
        } else if (config.keepAlive === true) {
          this.keepalives = 1;
        }
        if (typeof config.keepAliveInitialDelayMillis === "number") {
          this.keepalives_idle = Math.floor(config.keepAliveInitialDelayMillis / 1e3);
        }
      }
      getLibpqConnectionString(cb) {
        const params = [];
        add(params, this, "user");
        add(params, this, "password");
        add(params, this, "port");
        add(params, this, "application_name");
        add(params, this, "fallback_application_name");
        add(params, this, "connect_timeout");
        add(params, this, "options");
        const ssl = typeof this.ssl === "object" ? this.ssl : this.ssl ? { sslmode: this.ssl } : {};
        add(params, ssl, "sslmode");
        add(params, ssl, "sslca");
        add(params, ssl, "sslkey");
        add(params, ssl, "sslcert");
        add(params, ssl, "sslrootcert");
        if (this.database) {
          params.push("dbname=" + quoteParamValue(this.database));
        }
        if (this.replication) {
          params.push("replication=" + quoteParamValue(this.replication));
        }
        if (this.host) {
          params.push("host=" + quoteParamValue(this.host));
        }
        if (this.isDomainSocket) {
          return cb(null, params.join(" "));
        }
        if (this.client_encoding) {
          params.push("client_encoding=" + quoteParamValue(this.client_encoding));
        }
        dns.lookup(this.host, function(err, address) {
          if (err) return cb(err, null);
          params.push("hostaddr=" + quoteParamValue(address));
          return cb(null, params.join(" "));
        });
      }
    };
    module.exports = ConnectionParameters;
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/result.js
var require_result = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/result.js"(exports, module) {
    "use strict";
    var types3 = require_pg_types();
    var matchRegexp = /^([A-Za-z]+)(?: (\d+))?(?: (\d+))?/;
    var Result2 = class {
      constructor(rowMode, types4) {
        this.command = null;
        this.rowCount = null;
        this.oid = null;
        this.rows = [];
        this.fields = [];
        this._parsers = void 0;
        this._types = types4;
        this.RowCtor = null;
        this.rowAsArray = rowMode === "array";
        if (this.rowAsArray) {
          this.parseRow = this._parseRowAsArray;
        }
        this._prebuiltEmptyResultObject = null;
      }
      // adds a command complete message
      addCommandComplete(msg) {
        let match;
        if (msg.text) {
          match = matchRegexp.exec(msg.text);
        } else {
          match = matchRegexp.exec(msg.command);
        }
        if (match) {
          this.command = match[1];
          if (match[3]) {
            this.oid = parseInt(match[2], 10);
            this.rowCount = parseInt(match[3], 10);
          } else if (match[2]) {
            this.rowCount = parseInt(match[2], 10);
          }
        }
      }
      _parseRowAsArray(rowData) {
        const row = new Array(rowData.length);
        for (let i = 0, len = rowData.length; i < len; i++) {
          const rawValue = rowData[i];
          if (rawValue !== null) {
            row[i] = this._parsers[i](rawValue);
          } else {
            row[i] = null;
          }
        }
        return row;
      }
      parseRow(rowData) {
        const row = { ...this._prebuiltEmptyResultObject };
        for (let i = 0, len = rowData.length; i < len; i++) {
          const rawValue = rowData[i];
          const field = this.fields[i].name;
          if (rawValue !== null) {
            const v = this.fields[i].format === "binary" ? Buffer.from(rawValue) : rawValue;
            row[field] = this._parsers[i](v);
          } else {
            row[field] = null;
          }
        }
        return row;
      }
      addRow(row) {
        this.rows.push(row);
      }
      addFields(fieldDescriptions) {
        this.fields = fieldDescriptions;
        if (this.fields.length) {
          this._parsers = new Array(fieldDescriptions.length);
        }
        const row = {};
        for (let i = 0; i < fieldDescriptions.length; i++) {
          const desc2 = fieldDescriptions[i];
          row[desc2.name] = null;
          if (this._types) {
            this._parsers[i] = this._types.getTypeParser(desc2.dataTypeID, desc2.format || "text");
          } else {
            this._parsers[i] = types3.getTypeParser(desc2.dataTypeID, desc2.format || "text");
          }
        }
        this._prebuiltEmptyResultObject = { ...row };
      }
    };
    module.exports = Result2;
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/query.js
var require_query = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/query.js"(exports, module) {
    "use strict";
    var { EventEmitter } = __require("events");
    var Result2 = require_result();
    var utils = require_utils();
    var Query2 = class extends EventEmitter {
      constructor(config, values, callback) {
        super();
        config = utils.normalizeQueryConfig(config, values, callback);
        this.text = config.text;
        this.values = config.values;
        this.rows = config.rows;
        this.types = config.types;
        this.name = config.name;
        this.queryMode = config.queryMode;
        this.binary = config.binary;
        this.portal = config.portal || "";
        this.callback = config.callback;
        this._rowMode = config.rowMode;
        if (process.domain && config.callback) {
          this.callback = process.domain.bind(config.callback);
        }
        this._result = new Result2(this._rowMode, this.types);
        this._results = this._result;
        this._canceledDueToError = false;
      }
      requiresPreparation() {
        if (this.queryMode === "extended") {
          return true;
        }
        if (this.name) {
          return true;
        }
        if (this.rows) {
          return true;
        }
        if (!this.text) {
          return false;
        }
        if (!this.values) {
          return false;
        }
        return this.values.length > 0;
      }
      _checkForMultirow() {
        if (this._result.command) {
          if (!Array.isArray(this._results)) {
            this._results = [this._result];
          }
          this._result = new Result2(this._rowMode, this._result._types);
          this._results.push(this._result);
        }
      }
      // associates row metadata from the supplied
      // message with this query object
      // metadata used when parsing row results
      handleRowDescription(msg) {
        this._checkForMultirow();
        this._result.addFields(msg.fields);
        this._accumulateRows = this.callback || !this.listeners("row").length;
      }
      handleDataRow(msg) {
        let row;
        if (this._canceledDueToError) {
          return;
        }
        try {
          row = this._result.parseRow(msg.fields);
        } catch (err) {
          this._canceledDueToError = err;
          return;
        }
        this.emit("row", row, this._result);
        if (this._accumulateRows) {
          this._result.addRow(row);
        }
      }
      handleCommandComplete(msg, connection) {
        this._checkForMultirow();
        this._result.addCommandComplete(msg);
        if (this.rows) {
          connection.sync();
        }
      }
      // if a named prepared statement is created with empty query text
      // the backend will send an emptyQuery message but *not* a command complete message
      // since we pipeline sync immediately after execute we don't need to do anything here
      // unless we have rows specified, in which case we did not pipeline the initial sync call
      handleEmptyQuery(connection) {
        if (this.rows) {
          connection.sync();
        }
      }
      handleError(err, connection) {
        if (this._canceledDueToError) {
          err = this._canceledDueToError;
          this._canceledDueToError = false;
        }
        if (this.callback) {
          return this.callback(err);
        }
        this.emit("error", err);
      }
      handleReadyForQuery(con) {
        if (this._canceledDueToError) {
          return this.handleError(this._canceledDueToError, con);
        }
        if (this.callback) {
          try {
            this.callback(null, this._results);
          } catch (err) {
            process.nextTick(() => {
              throw err;
            });
          }
        }
        this.emit("end", this._results);
      }
      submit(connection) {
        if (typeof this.text !== "string" && typeof this.name !== "string") {
          return new Error("A query must have either text or a name. Supplying neither is unsupported.");
        }
        const previous = connection.parsedStatements[this.name];
        if (this.text && previous && this.text !== previous) {
          return new Error(`Prepared statements must be unique - '${this.name}' was used for a different statement`);
        }
        if (this.values && !Array.isArray(this.values)) {
          return new Error("Query values must be an array");
        }
        if (this.requiresPreparation()) {
          connection.stream.cork && connection.stream.cork();
          try {
            this.prepare(connection);
          } finally {
            connection.stream.uncork && connection.stream.uncork();
          }
        } else {
          connection.query(this.text);
        }
        return null;
      }
      hasBeenParsed(connection) {
        return this.name && connection.parsedStatements[this.name];
      }
      handlePortalSuspended(connection) {
        this._getRows(connection, this.rows);
      }
      _getRows(connection, rows) {
        connection.execute({
          portal: this.portal,
          rows
        });
        if (!rows) {
          connection.sync();
        } else {
          connection.flush();
        }
      }
      // http://developer.postgresql.org/pgdocs/postgres/protocol-flow.html#PROTOCOL-FLOW-EXT-QUERY
      prepare(connection) {
        if (!this.hasBeenParsed(connection)) {
          connection.parse({
            text: this.text,
            name: this.name,
            types: this.types
          });
        }
        try {
          connection.bind({
            portal: this.portal,
            statement: this.name,
            values: this.values,
            binary: this.binary,
            valueMapper: utils.prepareValue
          });
        } catch (err) {
          this.handleError(err, connection);
          return;
        }
        connection.describe({
          type: "P",
          name: this.portal || ""
        });
        this._getRows(connection, this.rows);
      }
      handleCopyInResponse(connection) {
        connection.sendCopyFail("No source stream defined");
      }
      handleCopyData(msg, connection) {
      }
    };
    module.exports = Query2;
  }
});

// node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/messages.js
var require_messages = __commonJS({
  "node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/messages.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.NoticeMessage = exports.DataRowMessage = exports.CommandCompleteMessage = exports.ReadyForQueryMessage = exports.NotificationResponseMessage = exports.BackendKeyDataMessage = exports.AuthenticationMD5Password = exports.ParameterStatusMessage = exports.ParameterDescriptionMessage = exports.RowDescriptionMessage = exports.Field = exports.CopyResponse = exports.CopyDataMessage = exports.DatabaseError = exports.copyDone = exports.emptyQuery = exports.replicationStart = exports.portalSuspended = exports.noData = exports.closeComplete = exports.bindComplete = exports.parseComplete = void 0;
    exports.parseComplete = {
      name: "parseComplete",
      length: 5
    };
    exports.bindComplete = {
      name: "bindComplete",
      length: 5
    };
    exports.closeComplete = {
      name: "closeComplete",
      length: 5
    };
    exports.noData = {
      name: "noData",
      length: 5
    };
    exports.portalSuspended = {
      name: "portalSuspended",
      length: 5
    };
    exports.replicationStart = {
      name: "replicationStart",
      length: 4
    };
    exports.emptyQuery = {
      name: "emptyQuery",
      length: 4
    };
    exports.copyDone = {
      name: "copyDone",
      length: 4
    };
    var DatabaseError2 = class extends Error {
      constructor(message, length, name) {
        super(message);
        this.length = length;
        this.name = name;
      }
    };
    exports.DatabaseError = DatabaseError2;
    var CopyDataMessage = class {
      constructor(length, chunk) {
        this.length = length;
        this.chunk = chunk;
        this.name = "copyData";
      }
    };
    exports.CopyDataMessage = CopyDataMessage;
    var CopyResponse = class {
      constructor(length, name, binary, columnCount) {
        this.length = length;
        this.name = name;
        this.binary = binary;
        this.columnTypes = new Array(columnCount);
      }
    };
    exports.CopyResponse = CopyResponse;
    var Field = class {
      constructor(name, tableID, columnID, dataTypeID, dataTypeSize, dataTypeModifier, format) {
        this.name = name;
        this.tableID = tableID;
        this.columnID = columnID;
        this.dataTypeID = dataTypeID;
        this.dataTypeSize = dataTypeSize;
        this.dataTypeModifier = dataTypeModifier;
        this.format = format;
      }
    };
    exports.Field = Field;
    var RowDescriptionMessage = class {
      constructor(length, fieldCount) {
        this.length = length;
        this.fieldCount = fieldCount;
        this.name = "rowDescription";
        this.fields = new Array(this.fieldCount);
      }
    };
    exports.RowDescriptionMessage = RowDescriptionMessage;
    var ParameterDescriptionMessage = class {
      constructor(length, parameterCount) {
        this.length = length;
        this.parameterCount = parameterCount;
        this.name = "parameterDescription";
        this.dataTypeIDs = new Array(this.parameterCount);
      }
    };
    exports.ParameterDescriptionMessage = ParameterDescriptionMessage;
    var ParameterStatusMessage = class {
      constructor(length, parameterName, parameterValue) {
        this.length = length;
        this.parameterName = parameterName;
        this.parameterValue = parameterValue;
        this.name = "parameterStatus";
      }
    };
    exports.ParameterStatusMessage = ParameterStatusMessage;
    var AuthenticationMD5Password = class {
      constructor(length, salt) {
        this.length = length;
        this.salt = salt;
        this.name = "authenticationMD5Password";
      }
    };
    exports.AuthenticationMD5Password = AuthenticationMD5Password;
    var BackendKeyDataMessage = class {
      constructor(length, processID, secretKey) {
        this.length = length;
        this.processID = processID;
        this.secretKey = secretKey;
        this.name = "backendKeyData";
      }
    };
    exports.BackendKeyDataMessage = BackendKeyDataMessage;
    var NotificationResponseMessage = class {
      constructor(length, processId, channel, payload) {
        this.length = length;
        this.processId = processId;
        this.channel = channel;
        this.payload = payload;
        this.name = "notification";
      }
    };
    exports.NotificationResponseMessage = NotificationResponseMessage;
    var ReadyForQueryMessage = class {
      constructor(length, status) {
        this.length = length;
        this.status = status;
        this.name = "readyForQuery";
      }
    };
    exports.ReadyForQueryMessage = ReadyForQueryMessage;
    var CommandCompleteMessage = class {
      constructor(length, text2) {
        this.length = length;
        this.text = text2;
        this.name = "commandComplete";
      }
    };
    exports.CommandCompleteMessage = CommandCompleteMessage;
    var DataRowMessage = class {
      constructor(length, fields) {
        this.length = length;
        this.fields = fields;
        this.name = "dataRow";
        this.fieldCount = fields.length;
      }
    };
    exports.DataRowMessage = DataRowMessage;
    var NoticeMessage = class {
      constructor(length, message) {
        this.length = length;
        this.message = message;
        this.name = "notice";
      }
    };
    exports.NoticeMessage = NoticeMessage;
  }
});

// node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/buffer-writer.js
var require_buffer_writer = __commonJS({
  "node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/buffer-writer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Writer = void 0;
    var Writer = class {
      constructor(size = 256) {
        this.size = size;
        this.offset = 5;
        this.headerPosition = 0;
        this.buffer = Buffer.allocUnsafe(size);
      }
      ensure(size) {
        const remaining = this.buffer.length - this.offset;
        if (remaining < size) {
          const oldBuffer = this.buffer;
          const newSize = oldBuffer.length + (oldBuffer.length >> 1) + size;
          this.buffer = Buffer.allocUnsafe(newSize);
          oldBuffer.copy(this.buffer, 0, 0, this.offset);
        }
      }
      addInt32(num) {
        this.ensure(4);
        this.buffer[this.offset++] = num >>> 24 & 255;
        this.buffer[this.offset++] = num >>> 16 & 255;
        this.buffer[this.offset++] = num >>> 8 & 255;
        this.buffer[this.offset++] = num >>> 0 & 255;
        return this;
      }
      addInt16(num) {
        this.ensure(2);
        this.buffer[this.offset++] = num >>> 8 & 255;
        this.buffer[this.offset++] = num >>> 0 & 255;
        return this;
      }
      addCString(string) {
        if (!string) {
          this.ensure(1);
        } else {
          const len = Buffer.byteLength(string);
          this.ensure(len + 1);
          this.buffer.write(string, this.offset, "utf-8");
          this.offset += len;
        }
        this.buffer[this.offset++] = 0;
        return this;
      }
      addString(string = "") {
        const len = Buffer.byteLength(string);
        this.ensure(len);
        this.buffer.write(string, this.offset);
        this.offset += len;
        return this;
      }
      // Write an Int32 byte-length prefix immediately followed by the string's UTF-8
      // bytes. Postgres' Bind wire format prefixes every parameter with its length,
      // and doing it in one method computes Buffer.byteLength ONCE — the previous
      // `addInt32(Buffer.byteLength(s)).addString(s)` pairing scanned the string
      // three times (byteLength for the prefix, byteLength again inside addString,
      // then the encode), which is costly for large text parameters.
      addInt32PrefixedString(string) {
        const len = Buffer.byteLength(string);
        this.ensure(4 + len);
        const buffer = this.buffer;
        let offset = this.offset;
        buffer[offset++] = len >>> 24 & 255;
        buffer[offset++] = len >>> 16 & 255;
        buffer[offset++] = len >>> 8 & 255;
        buffer[offset++] = len >>> 0 & 255;
        buffer.write(string, offset, "utf-8");
        this.offset = offset + len;
        return this;
      }
      add(otherBuffer) {
        this.ensure(otherBuffer.length);
        otherBuffer.copy(this.buffer, this.offset);
        this.offset += otherBuffer.length;
        return this;
      }
      /**
       * Appends an uninitialized block of {@link size} bytes to the buffer and returns its offset.
       */
      reserveUnsafe(size) {
        const offset = this.offset;
        this.ensure(size);
        this.offset += size;
        return offset;
      }
      join(code) {
        if (code) {
          this.buffer[this.headerPosition] = code;
          const length = this.offset - (this.headerPosition + 1);
          this.buffer.writeInt32BE(length, this.headerPosition + 1);
        }
        return this.buffer.slice(code ? 0 : 5, this.offset);
      }
      flush(code) {
        const result = this.join(code);
        this.offset = 5;
        this.headerPosition = 0;
        this.buffer = Buffer.allocUnsafe(this.size);
        return result;
      }
      clear() {
        this.offset = 5;
        this.headerPosition = 0;
      }
    };
    exports.Writer = Writer;
  }
});

// node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/serializer.js
var require_serializer = __commonJS({
  "node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/serializer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.serialize = void 0;
    var buffer_writer_1 = require_buffer_writer();
    var writer = new buffer_writer_1.Writer();
    var startup = (opts) => {
      writer.addInt16(3).addInt16(0);
      for (const key of Object.keys(opts)) {
        writer.addCString(key).addCString(opts[key]);
      }
      writer.addCString("client_encoding").addCString("UTF8");
      const bodyBuffer = writer.addCString("").flush();
      const length = bodyBuffer.length + 4;
      return new buffer_writer_1.Writer().addInt32(length).add(bodyBuffer).flush();
    };
    var requestSsl = () => {
      const response = Buffer.allocUnsafe(8);
      response.writeInt32BE(8, 0);
      response.writeInt32BE(80877103, 4);
      return response;
    };
    var password = (password2) => {
      return writer.addCString(password2).flush(
        112
        /* code.startup */
      );
    };
    var sendSASLInitialResponseMessage = function(mechanism, initialResponse) {
      writer.addCString(mechanism).addInt32PrefixedString(initialResponse);
      return writer.flush(
        112
        /* code.startup */
      );
    };
    var sendSCRAMClientFinalMessage = function(additionalData) {
      return writer.addString(additionalData).flush(
        112
        /* code.startup */
      );
    };
    var query = (text2) => {
      return writer.addCString(text2).flush(
        81
        /* code.query */
      );
    };
    var emptyArray = [];
    var parse = (query2) => {
      const name = query2.name || "";
      if (name.length > 63) {
        console.error("Warning! Postgres only supports 63 characters for query names.");
        console.error("You supplied %s (%s)", name, name.length);
        console.error("This can cause conflicts and silent errors executing queries");
      }
      const types3 = query2.types || emptyArray;
      const len = types3.length;
      const buffer = writer.addCString(name).addCString(query2.text).addInt16(len);
      for (let i = 0; i < len; i++) {
        buffer.addInt32(types3[i]);
      }
      return writer.flush(
        80
        /* code.parse */
      );
    };
    var writeValues = function(values, valueMapper, formatsOffset) {
      const len = values.length;
      for (let i = 0; i < len; i++) {
        const mappedVal = valueMapper ? valueMapper(values[i], i) : values[i];
        let formatByte = 0;
        if (mappedVal == null) {
          writer.addInt32(-1);
        } else if (mappedVal instanceof Buffer) {
          formatByte = 1;
          writer.addInt32(mappedVal.length);
          writer.add(mappedVal);
        } else {
          writer.addInt32PrefixedString(mappedVal);
        }
        const buf = writer.buffer;
        buf[formatsOffset++] = 0;
        buf[formatsOffset++] = formatByte;
      }
    };
    var bind = (config = {}) => {
      const portal = config.portal || "";
      const statement = config.statement || "";
      const binary = config.binary || false;
      const values = config.values || emptyArray;
      const len = values.length;
      writer.addCString(portal).addCString(statement);
      writer.addInt16(len);
      const formatsOffset = writer.reserveUnsafe(len * 2);
      writer.addInt16(len);
      try {
        writeValues(values, config.valueMapper, formatsOffset);
      } catch (err) {
        writer.clear();
        throw err;
      }
      writer.addInt16(1);
      writer.addInt16(
        binary ? 1 : 0
        /* ParamType.STRING */
      );
      return writer.flush(
        66
        /* code.bind */
      );
    };
    var emptyExecute = Buffer.from([69, 0, 0, 0, 9, 0, 0, 0, 0, 0]);
    var execute = (config) => {
      if (!config || !config.portal && !config.rows) {
        return emptyExecute;
      }
      const portal = config.portal || "";
      const rows = config.rows || 0;
      const portalLength = Buffer.byteLength(portal);
      const len = 4 + portalLength + 1 + 4;
      const buff = Buffer.allocUnsafe(1 + len);
      buff[0] = 69;
      buff.writeInt32BE(len, 1);
      buff.write(portal, 5, "utf-8");
      buff[portalLength + 5] = 0;
      buff.writeUInt32BE(rows, buff.length - 4);
      return buff;
    };
    var cancel = (processID, secretKey) => {
      const buffer = Buffer.allocUnsafe(16);
      buffer.writeInt32BE(16, 0);
      buffer.writeInt16BE(1234, 4);
      buffer.writeInt16BE(5678, 6);
      buffer.writeInt32BE(processID, 8);
      buffer.writeInt32BE(secretKey, 12);
      return buffer;
    };
    var cstringMessage = (code, string) => {
      const stringLen = Buffer.byteLength(string);
      const len = 4 + stringLen + 1;
      const buffer = Buffer.allocUnsafe(1 + len);
      buffer[0] = code;
      buffer.writeInt32BE(len, 1);
      buffer.write(string, 5, "utf-8");
      buffer[len] = 0;
      return buffer;
    };
    var emptyDescribePortal = writer.addCString("P").flush(
      68
      /* code.describe */
    );
    var emptyDescribeStatement = writer.addCString("S").flush(
      68
      /* code.describe */
    );
    var describe = (msg) => {
      return msg.name ? cstringMessage(68, `${msg.type}${msg.name || ""}`) : msg.type === "P" ? emptyDescribePortal : emptyDescribeStatement;
    };
    var close = (msg) => {
      const text2 = `${msg.type}${msg.name || ""}`;
      return cstringMessage(67, text2);
    };
    var copyData = (chunk) => {
      return writer.add(chunk).flush(
        100
        /* code.copyFromChunk */
      );
    };
    var copyFail = (message) => {
      return cstringMessage(102, message);
    };
    var codeOnlyBuffer = (code) => Buffer.from([code, 0, 0, 0, 4]);
    var flushBuffer = codeOnlyBuffer(
      72
      /* code.flush */
    );
    var syncBuffer = codeOnlyBuffer(
      83
      /* code.sync */
    );
    var endBuffer = codeOnlyBuffer(
      88
      /* code.end */
    );
    var copyDoneBuffer = codeOnlyBuffer(
      99
      /* code.copyDone */
    );
    var serialize = {
      startup,
      password,
      requestSsl,
      sendSASLInitialResponseMessage,
      sendSCRAMClientFinalMessage,
      query,
      parse,
      bind,
      execute,
      describe,
      close,
      flush: () => flushBuffer,
      sync: () => syncBuffer,
      end: () => endBuffer,
      copyData,
      copyDone: () => copyDoneBuffer,
      copyFail,
      cancel
    };
    exports.serialize = serialize;
  }
});

// node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/buffer-reader.js
var require_buffer_reader = __commonJS({
  "node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/buffer-reader.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BufferReader = void 0;
    var BufferReader = class {
      constructor(offset = 0) {
        this.offset = offset;
        this.buffer = Buffer.allocUnsafe(0);
        this.encoding = "utf-8";
      }
      setBuffer(offset, buffer) {
        this.offset = offset;
        this.buffer = buffer;
      }
      int16() {
        const result = this.buffer.readInt16BE(this.offset);
        this.offset += 2;
        return result;
      }
      byte() {
        const result = this.buffer[this.offset];
        this.offset++;
        return result;
      }
      int32() {
        const result = this.buffer.readInt32BE(this.offset);
        this.offset += 4;
        return result;
      }
      uint32() {
        const result = this.buffer.readUInt32BE(this.offset);
        this.offset += 4;
        return result;
      }
      string(length) {
        const result = this.buffer.toString(this.encoding, this.offset, this.offset + length);
        this.offset += length;
        return result;
      }
      cstring() {
        const start = this.offset;
        let end = start;
        while (this.buffer[end++]) {
        }
        this.offset = end;
        return this.buffer.toString(this.encoding, start, end - 1);
      }
      bytes(length) {
        const result = this.buffer.slice(this.offset, this.offset + length);
        this.offset += length;
        return result;
      }
    };
    exports.BufferReader = BufferReader;
  }
});

// node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/parser.js
var require_parser = __commonJS({
  "node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/parser.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Parser = void 0;
    var messages_1 = require_messages();
    var buffer_reader_1 = require_buffer_reader();
    var CODE_LENGTH = 1;
    var LEN_LENGTH = 4;
    var HEADER_LENGTH = CODE_LENGTH + LEN_LENGTH;
    var LATEINIT_LENGTH = -1;
    var emptyBuffer = Buffer.allocUnsafe(0);
    var Parser = class {
      constructor(opts) {
        this.buffer = emptyBuffer;
        this.bufferLength = 0;
        this.bufferOffset = 0;
        this.reader = new buffer_reader_1.BufferReader();
        if ((opts === null || opts === void 0 ? void 0 : opts.mode) === "binary") {
          throw new Error("Binary mode not supported yet");
        }
        this.mode = (opts === null || opts === void 0 ? void 0 : opts.mode) || "text";
      }
      parse(buffer, callback) {
        this.mergeBuffer(buffer);
        const bufferFullLength = this.bufferOffset + this.bufferLength;
        let offset = this.bufferOffset;
        while (offset + HEADER_LENGTH <= bufferFullLength) {
          const code = this.buffer[offset];
          const length = this.buffer.readUInt32BE(offset + CODE_LENGTH);
          const fullMessageLength = CODE_LENGTH + length;
          if (fullMessageLength + offset <= bufferFullLength) {
            const message = this.handlePacket(offset + HEADER_LENGTH, code, length, this.buffer);
            callback(message);
            offset += fullMessageLength;
          } else {
            break;
          }
        }
        if (offset === bufferFullLength) {
          this.buffer = emptyBuffer;
          this.bufferLength = 0;
          this.bufferOffset = 0;
        } else {
          this.bufferLength = bufferFullLength - offset;
          this.bufferOffset = offset;
        }
      }
      mergeBuffer(buffer) {
        if (this.bufferLength > 0) {
          const newLength = this.bufferLength + buffer.byteLength;
          const newFullLength = newLength + this.bufferOffset;
          if (newFullLength > this.buffer.byteLength) {
            let newBuffer;
            if (newLength <= this.buffer.byteLength && this.bufferOffset >= this.bufferLength) {
              newBuffer = this.buffer;
            } else {
              let newBufferLength = this.buffer.byteLength * 2;
              while (newLength >= newBufferLength) {
                newBufferLength *= 2;
              }
              newBuffer = Buffer.allocUnsafe(newBufferLength);
            }
            this.buffer.copy(newBuffer, 0, this.bufferOffset, this.bufferOffset + this.bufferLength);
            this.buffer = newBuffer;
            this.bufferOffset = 0;
          }
          buffer.copy(this.buffer, this.bufferOffset + this.bufferLength);
          this.bufferLength = newLength;
        } else {
          this.buffer = buffer;
          this.bufferOffset = 0;
          this.bufferLength = buffer.byteLength;
        }
      }
      handlePacket(offset, code, length, bytes) {
        const { reader } = this;
        reader.setBuffer(offset, bytes);
        let message;
        switch (code) {
          case 50:
            message = messages_1.bindComplete;
            break;
          case 49:
            message = messages_1.parseComplete;
            break;
          case 51:
            message = messages_1.closeComplete;
            break;
          case 110:
            message = messages_1.noData;
            break;
          case 115:
            message = messages_1.portalSuspended;
            break;
          case 99:
            message = messages_1.copyDone;
            break;
          case 87:
            message = messages_1.replicationStart;
            break;
          case 73:
            message = messages_1.emptyQuery;
            break;
          case 68:
            message = parseDataRowMessage(reader);
            break;
          case 67:
            message = parseCommandCompleteMessage(reader);
            break;
          case 90:
            message = parseReadyForQueryMessage(reader);
            break;
          case 65:
            message = parseNotificationMessage(reader);
            break;
          case 82:
            message = parseAuthenticationResponse(reader, length);
            break;
          case 83:
            message = parseParameterStatusMessage(reader);
            break;
          case 75:
            message = parseBackendKeyData(reader);
            break;
          case 69:
            message = parseErrorMessage(reader, "error");
            break;
          case 78:
            message = parseErrorMessage(reader, "notice");
            break;
          case 84:
            message = parseRowDescriptionMessage(reader);
            break;
          case 116:
            message = parseParameterDescriptionMessage(reader);
            break;
          case 71:
            message = parseCopyInMessage(reader);
            break;
          case 72:
            message = parseCopyOutMessage(reader);
            break;
          case 100:
            message = parseCopyData(reader, length);
            break;
          default:
            return new messages_1.DatabaseError("received invalid response: " + code.toString(16), length, "error");
        }
        reader.setBuffer(0, emptyBuffer);
        message.length = length;
        return message;
      }
    };
    exports.Parser = Parser;
    var parseReadyForQueryMessage = (reader) => {
      const status = reader.string(1);
      return new messages_1.ReadyForQueryMessage(LATEINIT_LENGTH, status);
    };
    var parseCommandCompleteMessage = (reader) => {
      const text2 = reader.cstring();
      return new messages_1.CommandCompleteMessage(LATEINIT_LENGTH, text2);
    };
    var parseCopyData = (reader, length) => {
      const chunk = reader.bytes(length - 4);
      return new messages_1.CopyDataMessage(LATEINIT_LENGTH, chunk);
    };
    var parseCopyInMessage = (reader) => parseCopyMessage(reader, "copyInResponse");
    var parseCopyOutMessage = (reader) => parseCopyMessage(reader, "copyOutResponse");
    var parseCopyMessage = (reader, messageName) => {
      const isBinary = reader.byte() !== 0;
      const columnCount = reader.int16();
      const message = new messages_1.CopyResponse(LATEINIT_LENGTH, messageName, isBinary, columnCount);
      for (let i = 0; i < columnCount; i++) {
        message.columnTypes[i] = reader.int16();
      }
      return message;
    };
    var parseNotificationMessage = (reader) => {
      const processId = reader.int32();
      const channel = reader.cstring();
      const payload = reader.cstring();
      return new messages_1.NotificationResponseMessage(LATEINIT_LENGTH, processId, channel, payload);
    };
    var parseRowDescriptionMessage = (reader) => {
      const fieldCount = reader.int16();
      const message = new messages_1.RowDescriptionMessage(LATEINIT_LENGTH, fieldCount);
      for (let i = 0; i < fieldCount; i++) {
        message.fields[i] = parseField(reader);
      }
      return message;
    };
    var parseField = (reader) => {
      const name = reader.cstring();
      const tableID = reader.uint32();
      const columnID = reader.int16();
      const dataTypeID = reader.uint32();
      const dataTypeSize = reader.int16();
      const dataTypeModifier = reader.int32();
      const mode = reader.int16() === 0 ? "text" : "binary";
      return new messages_1.Field(name, tableID, columnID, dataTypeID, dataTypeSize, dataTypeModifier, mode);
    };
    var parseParameterDescriptionMessage = (reader) => {
      const parameterCount = reader.int16();
      const message = new messages_1.ParameterDescriptionMessage(LATEINIT_LENGTH, parameterCount);
      for (let i = 0; i < parameterCount; i++) {
        message.dataTypeIDs[i] = reader.uint32();
      }
      return message;
    };
    var parseDataRowMessage = (reader) => {
      const fieldCount = reader.int16();
      const fields = new Array(fieldCount);
      for (let i = 0; i < fieldCount; i++) {
        const len = reader.int32();
        fields[i] = len === -1 ? null : reader.string(len);
      }
      return new messages_1.DataRowMessage(LATEINIT_LENGTH, fields);
    };
    var parseParameterStatusMessage = (reader) => {
      const name = reader.cstring();
      const value = reader.cstring();
      return new messages_1.ParameterStatusMessage(LATEINIT_LENGTH, name, value);
    };
    var parseBackendKeyData = (reader) => {
      const processID = reader.int32();
      const secretKey = reader.int32();
      return new messages_1.BackendKeyDataMessage(LATEINIT_LENGTH, processID, secretKey);
    };
    var parseAuthenticationResponse = (reader, length) => {
      const code = reader.int32();
      const message = {
        name: "authenticationOk",
        length
      };
      switch (code) {
        case 0:
          break;
        case 3:
          if (message.length === 8) {
            message.name = "authenticationCleartextPassword";
          }
          break;
        case 5:
          if (message.length === 12) {
            message.name = "authenticationMD5Password";
            const salt = reader.bytes(4);
            return new messages_1.AuthenticationMD5Password(LATEINIT_LENGTH, salt);
          }
          break;
        case 10:
          {
            message.name = "authenticationSASL";
            message.mechanisms = [];
            let mechanism;
            do {
              mechanism = reader.cstring();
              if (mechanism) {
                message.mechanisms.push(mechanism);
              }
            } while (mechanism);
          }
          break;
        case 11:
          message.name = "authenticationSASLContinue";
          message.data = reader.string(length - 8);
          break;
        case 12:
          message.name = "authenticationSASLFinal";
          message.data = reader.string(length - 8);
          break;
        default:
          throw new Error("Unknown authenticationOk message type " + code);
      }
      return message;
    };
    var parseErrorMessage = (reader, name) => {
      const fields = {};
      let fieldType = reader.string(1);
      while (fieldType !== "\0") {
        fields[fieldType] = reader.cstring();
        fieldType = reader.string(1);
      }
      const messageValue = fields.M;
      const message = name === "notice" ? new messages_1.NoticeMessage(LATEINIT_LENGTH, messageValue) : new messages_1.DatabaseError(messageValue, LATEINIT_LENGTH, name);
      message.severity = fields.S;
      message.code = fields.C;
      message.detail = fields.D;
      message.hint = fields.H;
      message.position = fields.P;
      message.internalPosition = fields.p;
      message.internalQuery = fields.q;
      message.where = fields.W;
      message.schema = fields.s;
      message.table = fields.t;
      message.column = fields.c;
      message.dataType = fields.d;
      message.constraint = fields.n;
      message.file = fields.F;
      message.line = fields.L;
      message.routine = fields.R;
      return message;
    };
  }
});

// node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/index.js
var require_dist = __commonJS({
  "node_modules/.pnpm/pg-protocol@1.16.1/node_modules/pg-protocol/dist/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DatabaseError = exports.serialize = void 0;
    exports.parse = parse;
    var messages_1 = require_messages();
    Object.defineProperty(exports, "DatabaseError", { enumerable: true, get: function() {
      return messages_1.DatabaseError;
    } });
    var serializer_1 = require_serializer();
    Object.defineProperty(exports, "serialize", { enumerable: true, get: function() {
      return serializer_1.serialize;
    } });
    var parser_1 = require_parser();
    function parse(stream, callback) {
      const parser = new parser_1.Parser();
      stream.on("data", (buffer) => parser.parse(buffer, callback));
      return new Promise((resolve) => stream.on("end", () => resolve()));
    }
  }
});

// node_modules/.pnpm/pg-cloudflare@1.4.1/node_modules/pg-cloudflare/dist/empty.js
var require_empty = __commonJS({
  "node_modules/.pnpm/pg-cloudflare@1.4.1/node_modules/pg-cloudflare/dist/empty.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = {};
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/stream.js
var require_stream = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/stream.js"(exports, module) {
    var { getStream, getSecureStream } = getStreamFuncs();
    module.exports = {
      /**
       * Get a socket stream compatible with the current runtime environment.
       * @returns {Duplex}
       */
      getStream,
      /**
       * Get a TLS secured socket, compatible with the current environment,
       * using the socket and other settings given in `options`.
       * @returns {Duplex}
       */
      getSecureStream
    };
    function getNodejsStreamFuncs() {
      function getStream2(ssl) {
        const net = __require("net");
        return new net.Socket();
      }
      function getSecureStream2(options) {
        const tls = __require("tls");
        return tls.connect(options);
      }
      return {
        getStream: getStream2,
        getSecureStream: getSecureStream2
      };
    }
    function getCloudflareStreamFuncs() {
      function getStream2(ssl) {
        const { CloudflareSocket } = require_empty();
        return new CloudflareSocket(ssl);
      }
      function getSecureStream2(options) {
        options.socket.startTls(options);
        return options.socket;
      }
      return {
        getStream: getStream2,
        getSecureStream: getSecureStream2
      };
    }
    function isCloudflareRuntime() {
      if (typeof navigator === "object" && navigator !== null && typeof navigator.userAgent === "string") {
        return navigator.userAgent === "Cloudflare-Workers";
      }
      if (typeof Response === "function") {
        const resp = new Response(null, { cf: { thing: true } });
        if (typeof resp.cf === "object" && resp.cf !== null && resp.cf.thing) {
          return true;
        }
      }
      return false;
    }
    function getStreamFuncs() {
      if (isCloudflareRuntime()) {
        return getCloudflareStreamFuncs();
      }
      return getNodejsStreamFuncs();
    }
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/connection.js
var require_connection = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/connection.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events").EventEmitter;
    var { parse, serialize } = require_dist();
    var { getStream, getSecureStream } = require_stream();
    var flushBuffer = serialize.flush();
    var syncBuffer = serialize.sync();
    var endBuffer = serialize.end();
    var Connection2 = class extends EventEmitter {
      constructor(config) {
        super();
        config = config || {};
        this.stream = config.stream || getStream(config.ssl);
        if (typeof this.stream === "function") {
          this.stream = this.stream(config);
        }
        this._keepAlive = config.keepAlive;
        this._keepAliveInitialDelayMillis = config.keepAliveInitialDelayMillis;
        this.lastBuffer = false;
        this.parsedStatements = {};
        this.ssl = config.ssl || false;
        this._ending = false;
        this._emitMessage = false;
        const self = this;
        this.on("newListener", function(eventName) {
          if (eventName === "message") {
            self._emitMessage = true;
          }
        });
      }
      connect(port, host) {
        const self = this;
        this._connecting = true;
        this.stream.setNoDelay(true);
        this.stream.connect(port, host);
        this.stream.once("connect", function() {
          if (self._keepAlive) {
            self.stream.setKeepAlive(true, self._keepAliveInitialDelayMillis);
          }
          self.emit("connect");
        });
        const reportStreamError = function(error) {
          if (self._ending && (error.code === "ECONNRESET" || error.code === "EPIPE")) {
            return;
          }
          self.emit("error", error);
        };
        this.stream.on("error", reportStreamError);
        this.stream.on("close", function() {
          self.emit("end");
        });
        if (!this.ssl) {
          return this.attachListeners(this.stream);
        }
        this.stream.once("data", function(buffer) {
          const responseCode = buffer.toString("utf8");
          switch (responseCode) {
            case "S":
              break;
            case "N":
              self.stream.end();
              return self.emit("error", new Error("The server does not support SSL connections"));
            default:
              self.stream.end();
              return self.emit("error", new Error("There was an error establishing an SSL connection"));
          }
          const options = {
            socket: self.stream
          };
          if (self.ssl !== true) {
            Object.assign(options, self.ssl);
            if ("key" in self.ssl) {
              options.key = self.ssl.key;
            }
          }
          const net = __require("net");
          if (net.isIP && net.isIP(host) === 0) {
            options.servername = host;
          }
          try {
            self.stream = getSecureStream(options);
          } catch (err) {
            return self.emit("error", err);
          }
          self.attachListeners(self.stream);
          self.stream.on("error", reportStreamError);
          self.emit("sslconnect");
        });
      }
      attachListeners(stream) {
        parse(stream, (msg) => {
          const eventName = msg.name === "error" ? "errorMessage" : msg.name;
          if (this._emitMessage) {
            this.emit("message", msg);
          }
          this.emit(eventName, msg);
        });
      }
      requestSsl() {
        this.stream.write(serialize.requestSsl());
      }
      startup(config) {
        this.stream.write(serialize.startup(config));
      }
      cancel(processID, secretKey) {
        this._send(serialize.cancel(processID, secretKey));
      }
      password(password) {
        this._send(serialize.password(password));
      }
      sendSASLInitialResponseMessage(mechanism, initialResponse) {
        this._send(serialize.sendSASLInitialResponseMessage(mechanism, initialResponse));
      }
      sendSCRAMClientFinalMessage(additionalData) {
        this._send(serialize.sendSCRAMClientFinalMessage(additionalData));
      }
      _send(buffer) {
        if (!this.stream.writable) {
          return false;
        }
        return this.stream.write(buffer);
      }
      query(text2) {
        this._send(serialize.query(text2));
      }
      // send parse message
      parse(query) {
        this._send(serialize.parse(query));
      }
      // send bind message
      bind(config) {
        this._send(serialize.bind(config));
      }
      // send execute message
      execute(config) {
        this._send(serialize.execute(config));
      }
      flush() {
        if (this.stream.writable) {
          this.stream.write(flushBuffer);
        }
      }
      sync() {
        this._ending = true;
        this._send(syncBuffer);
      }
      ref() {
        this.stream.ref();
      }
      unref() {
        this.stream.unref();
      }
      end() {
        this._ending = true;
        if (!this._connecting || !this.stream.writable) {
          this.stream.end();
          return;
        }
        return this.stream.write(endBuffer, () => {
          this.stream.end();
        });
      }
      close(msg) {
        this._send(serialize.close(msg));
      }
      describe(msg) {
        this._send(serialize.describe(msg));
      }
      sendCopyFromChunk(chunk) {
        this._send(serialize.copyData(chunk));
      }
      endCopyFrom() {
        this._send(serialize.copyDone());
      }
      sendCopyFail(msg) {
        this._send(serialize.copyFail(msg));
      }
    };
    module.exports = Connection2;
  }
});

// node_modules/.pnpm/split2@4.2.0/node_modules/split2/index.js
var require_split2 = __commonJS({
  "node_modules/.pnpm/split2@4.2.0/node_modules/split2/index.js"(exports, module) {
    "use strict";
    var { Transform } = __require("stream");
    var { StringDecoder } = __require("string_decoder");
    var kLast = Symbol("last");
    var kDecoder = Symbol("decoder");
    function transform(chunk, enc, cb) {
      let list;
      if (this.overflow) {
        const buf = this[kDecoder].write(chunk);
        list = buf.split(this.matcher);
        if (list.length === 1) return cb();
        list.shift();
        this.overflow = false;
      } else {
        this[kLast] += this[kDecoder].write(chunk);
        list = this[kLast].split(this.matcher);
      }
      this[kLast] = list.pop();
      for (let i = 0; i < list.length; i++) {
        try {
          push(this, this.mapper(list[i]));
        } catch (error) {
          return cb(error);
        }
      }
      this.overflow = this[kLast].length > this.maxLength;
      if (this.overflow && !this.skipOverflow) {
        cb(new Error("maximum buffer reached"));
        return;
      }
      cb();
    }
    function flush(cb) {
      this[kLast] += this[kDecoder].end();
      if (this[kLast]) {
        try {
          push(this, this.mapper(this[kLast]));
        } catch (error) {
          return cb(error);
        }
      }
      cb();
    }
    function push(self, val) {
      if (val !== void 0) {
        self.push(val);
      }
    }
    function noop(incoming) {
      return incoming;
    }
    function split(matcher, mapper, options) {
      matcher = matcher || /\r?\n/;
      mapper = mapper || noop;
      options = options || {};
      switch (arguments.length) {
        case 1:
          if (typeof matcher === "function") {
            mapper = matcher;
            matcher = /\r?\n/;
          } else if (typeof matcher === "object" && !(matcher instanceof RegExp) && !matcher[Symbol.split]) {
            options = matcher;
            matcher = /\r?\n/;
          }
          break;
        case 2:
          if (typeof matcher === "function") {
            options = mapper;
            mapper = matcher;
            matcher = /\r?\n/;
          } else if (typeof mapper === "object") {
            options = mapper;
            mapper = noop;
          }
      }
      options = Object.assign({}, options);
      options.autoDestroy = true;
      options.transform = transform;
      options.flush = flush;
      options.readableObjectMode = true;
      const stream = new Transform(options);
      stream[kLast] = "";
      stream[kDecoder] = new StringDecoder("utf8");
      stream.matcher = matcher;
      stream.mapper = mapper;
      stream.maxLength = options.maxLength;
      stream.skipOverflow = options.skipOverflow || false;
      stream.overflow = false;
      stream._destroy = function(err, cb) {
        this._writableState.errorEmitted = false;
        cb(err);
      };
      return stream;
    }
    module.exports = split;
  }
});

// node_modules/.pnpm/pgpass@1.0.5/node_modules/pgpass/lib/helper.js
var require_helper = __commonJS({
  "node_modules/.pnpm/pgpass@1.0.5/node_modules/pgpass/lib/helper.js"(exports, module) {
    "use strict";
    var path = __require("path");
    var Stream = __require("stream").Stream;
    var split = require_split2();
    var util2 = __require("util");
    var defaultPort = 5432;
    var isWin = process.platform === "win32";
    var warnStream = process.stderr;
    var S_IRWXG = 56;
    var S_IRWXO = 7;
    var S_IFMT = 61440;
    var S_IFREG = 32768;
    function isRegFile(mode) {
      return (mode & S_IFMT) == S_IFREG;
    }
    var fieldNames = ["host", "port", "database", "user", "password"];
    var nrOfFields = fieldNames.length;
    var passKey = fieldNames[nrOfFields - 1];
    function warn() {
      var isWritable = warnStream instanceof Stream && true === warnStream.writable;
      if (isWritable) {
        var args = Array.prototype.slice.call(arguments).concat("\n");
        warnStream.write(util2.format.apply(util2, args));
      }
    }
    Object.defineProperty(module.exports, "isWin", {
      get: function() {
        return isWin;
      },
      set: function(val) {
        isWin = val;
      }
    });
    module.exports.warnTo = function(stream) {
      var old = warnStream;
      warnStream = stream;
      return old;
    };
    module.exports.getFileName = function(rawEnv) {
      var env = rawEnv || process.env;
      var file = env.PGPASSFILE || (isWin ? path.join(env.APPDATA || "./", "postgresql", "pgpass.conf") : path.join(env.HOME || "./", ".pgpass"));
      return file;
    };
    module.exports.usePgPass = function(stats, fname) {
      if (Object.prototype.hasOwnProperty.call(process.env, "PGPASSWORD")) {
        return false;
      }
      if (isWin) {
        return true;
      }
      fname = fname || "<unkn>";
      if (!isRegFile(stats.mode)) {
        warn('WARNING: password file "%s" is not a plain file', fname);
        return false;
      }
      if (stats.mode & (S_IRWXG | S_IRWXO)) {
        warn('WARNING: password file "%s" has group or world access; permissions should be u=rw (0600) or less', fname);
        return false;
      }
      return true;
    };
    var matcher = module.exports.match = function(connInfo, entry) {
      return fieldNames.slice(0, -1).reduce(function(prev, field, idx) {
        if (idx == 1) {
          if (Number(connInfo[field] || defaultPort) === Number(entry[field])) {
            return prev && true;
          }
        }
        return prev && (entry[field] === "*" || entry[field] === connInfo[field]);
      }, true);
    };
    module.exports.getPassword = function(connInfo, stream, cb) {
      var pass;
      var lineStream = stream.pipe(split());
      function onLine(line2) {
        var entry = parseLine(line2);
        if (entry && isValidEntry(entry) && matcher(connInfo, entry)) {
          pass = entry[passKey];
          lineStream.end();
        }
      }
      var onEnd = function() {
        stream.destroy();
        cb(pass);
      };
      var onErr = function(err) {
        stream.destroy();
        warn("WARNING: error on reading file: %s", err);
        cb(void 0);
      };
      stream.on("error", onErr);
      lineStream.on("data", onLine).on("end", onEnd).on("error", onErr);
    };
    var parseLine = module.exports.parseLine = function(line2) {
      if (line2.length < 11 || line2.match(/^\s+#/)) {
        return null;
      }
      var curChar = "";
      var prevChar = "";
      var fieldIdx = 0;
      var startIdx = 0;
      var endIdx = 0;
      var obj = {};
      var isLastField = false;
      var addToObj = function(idx, i0, i1) {
        var field = line2.substring(i0, i1);
        if (!Object.hasOwnProperty.call(process.env, "PGPASS_NO_DEESCAPE")) {
          field = field.replace(/\\([:\\])/g, "$1");
        }
        obj[fieldNames[idx]] = field;
      };
      for (var i = 0; i < line2.length - 1; i += 1) {
        curChar = line2.charAt(i + 1);
        prevChar = line2.charAt(i);
        isLastField = fieldIdx == nrOfFields - 1;
        if (isLastField) {
          addToObj(fieldIdx, startIdx);
          break;
        }
        if (i >= 0 && curChar == ":" && prevChar !== "\\") {
          addToObj(fieldIdx, startIdx, i + 1);
          startIdx = i + 2;
          fieldIdx += 1;
        }
      }
      obj = Object.keys(obj).length === nrOfFields ? obj : null;
      return obj;
    };
    var isValidEntry = module.exports.isValidEntry = function(entry) {
      var rules = {
        // host
        0: function(x) {
          return x.length > 0;
        },
        // port
        1: function(x) {
          if (x === "*") {
            return true;
          }
          x = Number(x);
          return isFinite(x) && x > 0 && x < 9007199254740992 && Math.floor(x) === x;
        },
        // database
        2: function(x) {
          return x.length > 0;
        },
        // username
        3: function(x) {
          return x.length > 0;
        },
        // password
        4: function(x) {
          return x.length > 0;
        }
      };
      for (var idx = 0; idx < fieldNames.length; idx += 1) {
        var rule = rules[idx];
        var value = entry[fieldNames[idx]] || "";
        var res = rule(value);
        if (!res) {
          return false;
        }
      }
      return true;
    };
  }
});

// node_modules/.pnpm/pgpass@1.0.5/node_modules/pgpass/lib/index.js
var require_lib = __commonJS({
  "node_modules/.pnpm/pgpass@1.0.5/node_modules/pgpass/lib/index.js"(exports, module) {
    "use strict";
    var path = __require("path");
    var fs = __require("fs");
    var helper = require_helper();
    module.exports = function(connInfo, cb) {
      var file = helper.getFileName();
      fs.stat(file, function(err, stat) {
        if (err || !helper.usePgPass(stat, file)) {
          return cb(void 0);
        }
        var st = fs.createReadStream(file);
        helper.getPassword(connInfo, st, cb);
      });
    };
    module.exports.warnTo = helper.warnTo;
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/client.js
var require_client = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/client.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events").EventEmitter;
    var utils = require_utils();
    var sasl = require_sasl();
    var TypeOverrides2 = require_type_overrides();
    var ConnectionParameters = require_connection_parameters();
    var Query2 = require_query();
    var defaults2 = require_defaults();
    var Connection2 = require_connection();
    var crypto2 = require_utils2();
    var Client2 = class extends EventEmitter {
      constructor(config) {
        super();
        this.connectionParameters = new ConnectionParameters(config);
        this.user = this.connectionParameters.user;
        this.database = this.connectionParameters.database;
        this.port = this.connectionParameters.port;
        this.host = this.connectionParameters.host;
        Object.defineProperty(this, "password", {
          configurable: true,
          enumerable: false,
          writable: true,
          value: this.connectionParameters.password
        });
        this.replication = this.connectionParameters.replication;
        const c = config || {};
        this._Promise = c.Promise || global.Promise;
        this._types = new TypeOverrides2(c.types);
        this._ending = false;
        this._ended = false;
        this._connecting = false;
        this._connected = false;
        this._connectionError = false;
        this._queryable = true;
        this.enableChannelBinding = Boolean(c.enableChannelBinding);
        this.connection = c.connection || new Connection2({
          stream: c.stream,
          ssl: this.connectionParameters.ssl,
          keepAlive: c.keepAlive || false,
          keepAliveInitialDelayMillis: c.keepAliveInitialDelayMillis || 0,
          encoding: this.connectionParameters.client_encoding || "utf8"
        });
        this.queryQueue = [];
        this.binary = c.binary || defaults2.binary;
        this.processID = null;
        this.secretKey = null;
        this.ssl = this.connectionParameters.ssl || false;
        if (this.ssl && this.ssl.key) {
          Object.defineProperty(this.ssl, "key", {
            enumerable: false
          });
        }
        this._connectionTimeoutMillis = c.connectionTimeoutMillis || 0;
      }
      _errorAllQueries(err) {
        const enqueueError = (query) => {
          process.nextTick(() => {
            query.handleError(err, this.connection);
          });
        };
        if (this.activeQuery) {
          enqueueError(this.activeQuery);
          this.activeQuery = null;
        }
        this.queryQueue.forEach(enqueueError);
        this.queryQueue.length = 0;
      }
      _connect(callback) {
        const self = this;
        const con = this.connection;
        this._connectionCallback = callback;
        if (this._connecting || this._connected) {
          const err = new Error("Client has already been connected. You cannot reuse a client.");
          process.nextTick(() => {
            callback(err);
          });
          return;
        }
        this._connecting = true;
        if (this._connectionTimeoutMillis > 0) {
          this.connectionTimeoutHandle = setTimeout(() => {
            con._ending = true;
            con.stream.destroy(new Error("timeout expired"));
          }, this._connectionTimeoutMillis);
          if (this.connectionTimeoutHandle.unref) {
            this.connectionTimeoutHandle.unref();
          }
        }
        if (this.host && this.host.indexOf("/") === 0) {
          con.connect(this.host + "/.s.PGSQL." + this.port);
        } else {
          con.connect(this.port, this.host);
        }
        con.on("connect", function() {
          if (self.ssl) {
            con.requestSsl();
          } else {
            con.startup(self.getStartupConf());
          }
        });
        con.on("sslconnect", function() {
          con.startup(self.getStartupConf());
        });
        this._attachListeners(con);
        con.once("end", () => {
          const error = this._ending ? new Error("Connection terminated") : new Error("Connection terminated unexpectedly");
          clearTimeout(this.connectionTimeoutHandle);
          this._errorAllQueries(error);
          this._ended = true;
          if (!this._ending) {
            if (this._connecting && !this._connectionError) {
              if (this._connectionCallback) {
                this._connectionCallback(error);
              } else {
                this._handleErrorEvent(error);
              }
            } else if (!this._connectionError) {
              this._handleErrorEvent(error);
            }
          }
          process.nextTick(() => {
            this.emit("end");
          });
        });
      }
      connect(callback) {
        if (callback) {
          this._connect(callback);
          return;
        }
        return new this._Promise((resolve, reject) => {
          this._connect((error) => {
            if (error) {
              reject(error);
            } else {
              resolve();
            }
          });
        });
      }
      _attachListeners(con) {
        con.on("authenticationCleartextPassword", this._handleAuthCleartextPassword.bind(this));
        con.on("authenticationMD5Password", this._handleAuthMD5Password.bind(this));
        con.on("authenticationSASL", this._handleAuthSASL.bind(this));
        con.on("authenticationSASLContinue", this._handleAuthSASLContinue.bind(this));
        con.on("authenticationSASLFinal", this._handleAuthSASLFinal.bind(this));
        con.on("backendKeyData", this._handleBackendKeyData.bind(this));
        con.on("error", this._handleErrorEvent.bind(this));
        con.on("errorMessage", this._handleErrorMessage.bind(this));
        con.on("readyForQuery", this._handleReadyForQuery.bind(this));
        con.on("notice", this._handleNotice.bind(this));
        con.on("rowDescription", this._handleRowDescription.bind(this));
        con.on("dataRow", this._handleDataRow.bind(this));
        con.on("portalSuspended", this._handlePortalSuspended.bind(this));
        con.on("emptyQuery", this._handleEmptyQuery.bind(this));
        con.on("commandComplete", this._handleCommandComplete.bind(this));
        con.on("parseComplete", this._handleParseComplete.bind(this));
        con.on("copyInResponse", this._handleCopyInResponse.bind(this));
        con.on("copyData", this._handleCopyData.bind(this));
        con.on("notification", this._handleNotification.bind(this));
      }
      // TODO(bmc): deprecate pgpass "built in" integration since this.password can be a function
      // it can be supplied by the user if required - this is a breaking change!
      _checkPgPass(cb) {
        const con = this.connection;
        if (typeof this.password === "function") {
          this._Promise.resolve().then(() => this.password()).then((pass) => {
            if (pass !== void 0) {
              if (typeof pass !== "string") {
                con.emit("error", new TypeError("Password must be a string"));
                return;
              }
              this.connectionParameters.password = this.password = pass;
            } else {
              this.connectionParameters.password = this.password = null;
            }
            cb();
          }).catch((err) => {
            con.emit("error", err);
          });
        } else if (this.password !== null) {
          cb();
        } else {
          try {
            const pgPass = require_lib();
            pgPass(this.connectionParameters, (pass) => {
              if (void 0 !== pass) {
                this.connectionParameters.password = this.password = pass;
              }
              cb();
            });
          } catch (e) {
            this.emit("error", e);
          }
        }
      }
      _handleAuthCleartextPassword(msg) {
        this._checkPgPass(() => {
          this.connection.password(this.password);
        });
      }
      _handleAuthMD5Password(msg) {
        this._checkPgPass(async () => {
          try {
            const hashedPassword = await crypto2.postgresMd5PasswordHash(this.user, this.password, msg.salt);
            this.connection.password(hashedPassword);
          } catch (e) {
            this.emit("error", e);
          }
        });
      }
      _handleAuthSASL(msg) {
        this._checkPgPass(() => {
          try {
            this.saslSession = sasl.startSession(msg.mechanisms, this.enableChannelBinding && this.connection.stream);
            this.connection.sendSASLInitialResponseMessage(this.saslSession.mechanism, this.saslSession.response);
          } catch (err) {
            this.connection.emit("error", err);
          }
        });
      }
      async _handleAuthSASLContinue(msg) {
        try {
          await sasl.continueSession(
            this.saslSession,
            this.password,
            msg.data,
            this.enableChannelBinding && this.connection.stream
          );
          this.connection.sendSCRAMClientFinalMessage(this.saslSession.response);
        } catch (err) {
          this.connection.emit("error", err);
        }
      }
      _handleAuthSASLFinal(msg) {
        try {
          sasl.finalizeSession(this.saslSession, msg.data);
          this.saslSession = null;
        } catch (err) {
          this.connection.emit("error", err);
        }
      }
      _handleBackendKeyData(msg) {
        this.processID = msg.processID;
        this.secretKey = msg.secretKey;
      }
      _handleReadyForQuery(msg) {
        if (this._connecting) {
          this._connecting = false;
          this._connected = true;
          clearTimeout(this.connectionTimeoutHandle);
          if (this._connectionCallback) {
            this._connectionCallback(null, this);
            this._connectionCallback = null;
          }
          this.emit("connect");
        }
        const { activeQuery } = this;
        this.activeQuery = null;
        this.readyForQuery = true;
        if (activeQuery) {
          activeQuery.handleReadyForQuery(this.connection);
        }
        this._pulseQueryQueue();
      }
      // if we receive an error event or error message
      // during the connection process we handle it here
      _handleErrorWhileConnecting(err) {
        if (this._connectionError) {
          return;
        }
        this._connectionError = true;
        clearTimeout(this.connectionTimeoutHandle);
        if (this._connectionCallback) {
          return this._connectionCallback(err);
        }
        this.emit("error", err);
      }
      // if we're connected and we receive an error event from the connection
      // this means the socket is dead - do a hard abort of all queries and emit
      // the socket error on the client as well
      _handleErrorEvent(err) {
        if (this._connecting) {
          return this._handleErrorWhileConnecting(err);
        }
        this._queryable = false;
        this._errorAllQueries(err);
        this.emit("error", err);
      }
      // handle error messages from the postgres backend
      _handleErrorMessage(msg) {
        if (this._connecting) {
          return this._handleErrorWhileConnecting(msg);
        }
        const activeQuery = this.activeQuery;
        if (!activeQuery) {
          this._handleErrorEvent(msg);
          return;
        }
        this.activeQuery = null;
        activeQuery.handleError(msg, this.connection);
      }
      _handleRowDescription(msg) {
        this.activeQuery.handleRowDescription(msg);
      }
      _handleDataRow(msg) {
        this.activeQuery.handleDataRow(msg);
      }
      _handlePortalSuspended(msg) {
        this.activeQuery.handlePortalSuspended(this.connection);
      }
      _handleEmptyQuery(msg) {
        this.activeQuery.handleEmptyQuery(this.connection);
      }
      _handleCommandComplete(msg) {
        if (this.activeQuery == null) {
          const error = new Error("Received unexpected commandComplete message from backend.");
          this._handleErrorEvent(error);
          return;
        }
        this.activeQuery.handleCommandComplete(msg, this.connection);
      }
      _handleParseComplete() {
        if (this.activeQuery == null) {
          const error = new Error("Received unexpected parseComplete message from backend.");
          this._handleErrorEvent(error);
          return;
        }
        if (this.activeQuery.name) {
          this.connection.parsedStatements[this.activeQuery.name] = this.activeQuery.text;
        }
      }
      _handleCopyInResponse(msg) {
        this.activeQuery.handleCopyInResponse(this.connection);
      }
      _handleCopyData(msg) {
        this.activeQuery.handleCopyData(msg, this.connection);
      }
      _handleNotification(msg) {
        this.emit("notification", msg);
      }
      _handleNotice(msg) {
        this.emit("notice", msg);
      }
      getStartupConf() {
        const params = this.connectionParameters;
        const data = {
          user: params.user,
          database: params.database
        };
        const appName = params.application_name || params.fallback_application_name;
        if (appName) {
          data.application_name = appName;
        }
        if (params.replication) {
          data.replication = "" + params.replication;
        }
        if (params.statement_timeout) {
          data.statement_timeout = String(parseInt(params.statement_timeout, 10));
        }
        if (params.lock_timeout) {
          data.lock_timeout = String(parseInt(params.lock_timeout, 10));
        }
        if (params.idle_in_transaction_session_timeout) {
          data.idle_in_transaction_session_timeout = String(parseInt(params.idle_in_transaction_session_timeout, 10));
        }
        if (params.options) {
          data.options = params.options;
        }
        return data;
      }
      cancel(client, query) {
        if (client.activeQuery === query) {
          const con = this.connection;
          if (this.host && this.host.indexOf("/") === 0) {
            con.connect(this.host + "/.s.PGSQL." + this.port);
          } else {
            con.connect(this.port, this.host);
          }
          con.on("connect", function() {
            con.cancel(client.processID, client.secretKey);
          });
        } else if (client.queryQueue.indexOf(query) !== -1) {
          client.queryQueue.splice(client.queryQueue.indexOf(query), 1);
        }
      }
      setTypeParser(oid, format, parseFn) {
        return this._types.setTypeParser(oid, format, parseFn);
      }
      getTypeParser(oid, format) {
        return this._types.getTypeParser(oid, format);
      }
      // escapeIdentifier and escapeLiteral moved to utility functions & exported
      // on PG
      // re-exported here for backwards compatibility
      escapeIdentifier(str) {
        return utils.escapeIdentifier(str);
      }
      escapeLiteral(str) {
        return utils.escapeLiteral(str);
      }
      _pulseQueryQueue() {
        if (this.readyForQuery === true) {
          this.activeQuery = this.queryQueue.shift();
          if (this.activeQuery) {
            this.readyForQuery = false;
            this.hasExecuted = true;
            const queryError = this.activeQuery.submit(this.connection);
            if (queryError) {
              process.nextTick(() => {
                this.activeQuery.handleError(queryError, this.connection);
                this.readyForQuery = true;
                this._pulseQueryQueue();
              });
            }
          } else if (this.hasExecuted) {
            this.activeQuery = null;
            this.emit("drain");
          }
        }
      }
      query(config, values, callback) {
        let query;
        let result;
        let readTimeout;
        let readTimeoutTimer;
        let queryCallback;
        if (config === null || config === void 0) {
          throw new TypeError("Client was passed a null or undefined query");
        } else if (typeof config.submit === "function") {
          readTimeout = config.query_timeout || this.connectionParameters.query_timeout;
          result = query = config;
          if (typeof values === "function") {
            query.callback = query.callback || values;
          }
        } else {
          readTimeout = config.query_timeout || this.connectionParameters.query_timeout;
          query = new Query2(config, values, callback);
          if (!query.callback) {
            result = new this._Promise((resolve, reject) => {
              query.callback = (err, res) => err ? reject(err) : resolve(res);
            }).catch((err) => {
              Error.captureStackTrace(err);
              throw err;
            });
          }
        }
        if (readTimeout) {
          queryCallback = query.callback;
          readTimeoutTimer = setTimeout(() => {
            const error = new Error("Query read timeout");
            process.nextTick(() => {
              query.handleError(error, this.connection);
            });
            queryCallback(error);
            query.callback = () => {
            };
            const index2 = this.queryQueue.indexOf(query);
            if (index2 > -1) {
              this.queryQueue.splice(index2, 1);
            }
            this._pulseQueryQueue();
          }, readTimeout);
          query.callback = (err, res) => {
            clearTimeout(readTimeoutTimer);
            queryCallback(err, res);
          };
        }
        if (this.binary && !query.binary) {
          query.binary = true;
        }
        if (query._result && !query._result._types) {
          query._result._types = this._types;
        }
        if (!this._queryable) {
          process.nextTick(() => {
            query.handleError(new Error("Client has encountered a connection error and is not queryable"), this.connection);
          });
          return result;
        }
        if (this._ending) {
          process.nextTick(() => {
            query.handleError(new Error("Client was closed and is not queryable"), this.connection);
          });
          return result;
        }
        this.queryQueue.push(query);
        this._pulseQueryQueue();
        return result;
      }
      ref() {
        this.connection.ref();
      }
      unref() {
        this.connection.unref();
      }
      end(cb) {
        this._ending = true;
        if (!this.connection._connecting || this._ended) {
          if (cb) {
            cb();
          } else {
            return this._Promise.resolve();
          }
        }
        if (this.activeQuery || !this._queryable) {
          this.connection.stream.destroy();
        } else {
          this.connection.end();
        }
        if (cb) {
          this.connection.once("end", cb);
        } else {
          return new this._Promise((resolve) => {
            this.connection.once("end", resolve);
          });
        }
      }
    };
    Client2.Query = Query2;
    module.exports = Client2;
  }
});

// node_modules/.pnpm/pg-pool@3.14.0_pg@8.16.3/node_modules/pg-pool/index.js
var require_pg_pool = __commonJS({
  "node_modules/.pnpm/pg-pool@3.14.0_pg@8.16.3/node_modules/pg-pool/index.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events").EventEmitter;
    var NOOP = function() {
    };
    var removeWhere = (list, predicate) => {
      const i = list.findIndex(predicate);
      return i === -1 ? void 0 : list.splice(i, 1)[0];
    };
    var IdleItem = class {
      constructor(client, idleListener, timeoutId) {
        this.client = client;
        this.idleListener = idleListener;
        this.timeoutId = timeoutId;
      }
    };
    var PendingItem = class {
      constructor(callback) {
        this.callback = callback;
      }
    };
    function throwOnDoubleRelease() {
      throw new Error("Release called on client which has already been released to the pool.");
    }
    function promisify(Promise2, callback) {
      if (callback) {
        return { callback, result: void 0 };
      }
      let rej;
      let res;
      const cb = function(err, client) {
        err ? rej(err) : res(client);
      };
      const result = new Promise2(function(resolve, reject) {
        res = resolve;
        rej = reject;
      }).catch((err) => {
        Error.captureStackTrace(err);
        throw err;
      });
      return { callback: cb, result };
    }
    function makeIdleListener(pool, client) {
      return function idleListener(err) {
        err.client = client;
        client.removeListener("error", idleListener);
        client.on("error", () => {
          pool.log("additional client error after disconnection due to error", err);
        });
        pool._remove(client);
        pool.emit("error", err, client);
      };
    }
    var Pool3 = class extends EventEmitter {
      constructor(options, Client2) {
        super();
        this.options = Object.assign({}, options);
        if (options != null && "password" in options) {
          Object.defineProperty(this.options, "password", {
            configurable: true,
            enumerable: false,
            writable: true,
            value: options.password
          });
        }
        if (options != null && options.ssl && options.ssl.key) {
          Object.defineProperty(this.options.ssl, "key", {
            enumerable: false
          });
        }
        this.options.max = this.options.max || this.options.poolSize || 10;
        this.options.min = this.options.min || 0;
        this.options.maxUses = this.options.maxUses || Infinity;
        this.options.allowExitOnIdle = this.options.allowExitOnIdle || false;
        this.options.maxLifetimeSeconds = this.options.maxLifetimeSeconds || 0;
        this.log = this.options.log || function() {
        };
        this.Client = this.options.Client || Client2 || require_lib2().Client;
        this.Promise = this.options.Promise || global.Promise;
        if (typeof this.options.idleTimeoutMillis === "undefined") {
          this.options.idleTimeoutMillis = 1e4;
        }
        this._clients = [];
        this._idle = [];
        this._expired = /* @__PURE__ */ new WeakSet();
        this._pendingQueue = [];
        this._endCallback = void 0;
        this.ending = false;
        this.ended = false;
      }
      _promiseTry(f) {
        const Promise2 = this.Promise;
        if (typeof Promise2.try === "function") {
          return Promise2.try(f);
        }
        return new Promise2((resolve) => resolve(f()));
      }
      _isFull() {
        return this._clients.length >= this.options.max;
      }
      _isAboveMin() {
        return this._clients.length > this.options.min;
      }
      _pulseQueue() {
        this.log("pulse queue");
        if (this.ended) {
          this.log("pulse queue ended");
          return;
        }
        if (this.ending) {
          this.log("pulse queue on ending");
          if (this._idle.length) {
            this._idle.slice().map((item) => {
              this._remove(item.client);
            });
          }
          if (!this._clients.length) {
            this.ended = true;
            this._endCallback();
          }
          return;
        }
        if (!this._pendingQueue.length) {
          this.log("no queued requests");
          return;
        }
        if (!this._idle.length && this._isFull()) {
          return;
        }
        const pendingItem = this._pendingQueue.shift();
        if (this._idle.length) {
          const idleItem = this._idle.pop();
          clearTimeout(idleItem.timeoutId);
          const client = idleItem.client;
          client.ref && client.ref();
          const idleListener = idleItem.idleListener;
          return this._acquireClient(client, pendingItem, idleListener, false);
        }
        if (!this._isFull()) {
          return this.newClient(pendingItem);
        }
        throw new Error("unexpected condition");
      }
      _remove(client, callback) {
        const removed = removeWhere(this._idle, (item) => item.client === client);
        if (removed !== void 0) {
          clearTimeout(removed.timeoutId);
        }
        this._clients = this._clients.filter((c) => c !== client);
        const context = this;
        client.end(() => {
          context.emit("remove", client);
          if (typeof callback === "function") {
            callback();
          }
        });
      }
      connect(cb) {
        if (this.ending) {
          const err = new Error("Cannot use a pool after calling end on the pool");
          return cb ? cb(err) : this.Promise.reject(err);
        }
        const response = promisify(this.Promise, cb);
        const result = response.result;
        if (this._isFull() || this._idle.length) {
          if (this._idle.length) {
            process.nextTick(() => this._pulseQueue());
          }
          if (!this.options.connectionTimeoutMillis) {
            this._pendingQueue.push(new PendingItem(response.callback));
            return result;
          }
          const queueCallback = (err, res, done) => {
            clearTimeout(tid);
            response.callback(err, res, done);
          };
          const pendingItem = new PendingItem(queueCallback);
          const tid = setTimeout(() => {
            removeWhere(this._pendingQueue, (i) => i.callback === queueCallback);
            pendingItem.timedOut = true;
            response.callback(new Error("timeout exceeded when trying to connect"));
          }, this.options.connectionTimeoutMillis);
          if (tid.unref) {
            tid.unref();
          }
          this._pendingQueue.push(pendingItem);
          return result;
        }
        this.newClient(new PendingItem(response.callback));
        return result;
      }
      newClient(pendingItem) {
        const client = new this.Client(this.options);
        this._clients.push(client);
        const idleListener = makeIdleListener(this, client);
        this.log("checking client timeout");
        let tid;
        let timeoutHit = false;
        if (this.options.connectionTimeoutMillis) {
          tid = setTimeout(() => {
            if (client.connection) {
              this.log("ending client due to timeout");
              timeoutHit = true;
              client.connection.stream.destroy();
            } else if (!client.isConnected()) {
              this.log("ending client due to timeout");
              timeoutHit = true;
              client.end();
            }
          }, this.options.connectionTimeoutMillis);
        }
        this.log("connecting new client");
        client.connect((err) => {
          if (tid) {
            clearTimeout(tid);
          }
          client.on("error", idleListener);
          if (err) {
            this.log("client failed to connect", err);
            this._clients = this._clients.filter((c) => c !== client);
            if (timeoutHit) {
              err = new Error("Connection terminated due to connection timeout", { cause: err });
            }
            this._pulseQueue();
            if (!pendingItem.timedOut) {
              pendingItem.callback(err, void 0, NOOP);
            }
          } else {
            this.log("new client connected");
            if (this.options.onConnect) {
              this._promiseTry(() => this.options.onConnect(client)).then(
                () => {
                  this._afterConnect(client, pendingItem, idleListener);
                },
                (hookErr) => {
                  this._clients = this._clients.filter((c) => c !== client);
                  client.end(() => {
                    this._pulseQueue();
                    if (!pendingItem.timedOut) {
                      pendingItem.callback(hookErr, void 0, NOOP);
                    }
                  });
                }
              );
              return;
            }
            return this._afterConnect(client, pendingItem, idleListener);
          }
        });
      }
      _afterConnect(client, pendingItem, idleListener) {
        if (this.options.maxLifetimeSeconds !== 0) {
          const maxLifetimeTimeout = setTimeout(() => {
            this.log("ending client due to expired lifetime");
            this._expired.add(client);
            const idleIndex = this._idle.findIndex((idleItem) => idleItem.client === client);
            if (idleIndex !== -1) {
              this._acquireClient(
                client,
                new PendingItem((err, client2, clientRelease) => clientRelease()),
                idleListener,
                false
              );
            }
          }, this.options.maxLifetimeSeconds * 1e3);
          maxLifetimeTimeout.unref();
          client.once("end", () => clearTimeout(maxLifetimeTimeout));
        }
        return this._acquireClient(client, pendingItem, idleListener, true);
      }
      // acquire a client for a pending work item
      _acquireClient(client, pendingItem, idleListener, isNew) {
        if (isNew) {
          this.emit("connect", client);
        }
        this.emit("acquire", client);
        client.release = this._releaseOnce(client, idleListener);
        client.removeListener("error", idleListener);
        if (!pendingItem.timedOut) {
          if (isNew && this.options.verify) {
            this.options.verify(client, (err) => {
              if (err) {
                client.release(err);
                return pendingItem.callback(err, void 0, NOOP);
              }
              pendingItem.callback(void 0, client, client.release);
            });
          } else {
            pendingItem.callback(void 0, client, client.release);
          }
        } else {
          if (isNew && this.options.verify) {
            this.options.verify(client, client.release);
          } else {
            client.release();
          }
        }
      }
      // returns a function that wraps _release and throws if called more than once
      _releaseOnce(client, idleListener) {
        let released = false;
        return (err) => {
          if (released) {
            throwOnDoubleRelease();
          }
          released = true;
          this._release(client, idleListener, err);
        };
      }
      // release a client back to the poll, include an error
      // to remove it from the pool
      _release(client, idleListener, err) {
        client.on("error", idleListener);
        client._poolUseCount = (client._poolUseCount || 0) + 1;
        this.emit("release", err, client);
        if (err || this.ending || !client._queryable || client._ending || client._poolUseCount >= this.options.maxUses) {
          if (client._poolUseCount >= this.options.maxUses) {
            this.log("remove expended client");
          }
          return this._remove(client, this._pulseQueue.bind(this));
        }
        const isExpired = this._expired.has(client);
        if (isExpired) {
          this.log("remove expired client");
          this._expired.delete(client);
          return this._remove(client, this._pulseQueue.bind(this));
        }
        let tid;
        if (this.options.idleTimeoutMillis && this._isAboveMin()) {
          tid = setTimeout(() => {
            if (this._isAboveMin()) {
              this.log("remove idle client");
              this._remove(client, this._pulseQueue.bind(this));
            }
          }, this.options.idleTimeoutMillis);
          if (this.options.allowExitOnIdle) {
            tid.unref();
          }
        }
        if (this.options.allowExitOnIdle) {
          client.unref();
        }
        this._idle.push(new IdleItem(client, idleListener, tid));
        this._pulseQueue();
      }
      query(text2, values, cb) {
        if (typeof text2 === "function") {
          const response2 = promisify(this.Promise, text2);
          setImmediate(function() {
            return response2.callback(new Error("Passing a function as the first parameter to pool.query is not supported"));
          });
          return response2.result;
        }
        if (typeof values === "function") {
          cb = values;
          values = void 0;
        }
        const response = promisify(this.Promise, cb);
        cb = response.callback;
        this.connect((err, client) => {
          if (err) {
            return cb(err);
          }
          let clientReleased = false;
          const onError = (err2) => {
            if (clientReleased) {
              return;
            }
            clientReleased = true;
            client.release(err2);
            cb(err2);
          };
          client.once("error", onError);
          this.log("dispatching query");
          try {
            client.query(text2, values, (err2, res) => {
              this.log("query dispatched");
              client.removeListener("error", onError);
              if (clientReleased) {
                return;
              }
              clientReleased = true;
              client.release(err2);
              if (err2) {
                return cb(err2);
              }
              return cb(void 0, res);
            });
          } catch (err2) {
            client.release(err2);
            return cb(err2);
          }
        });
        return response.result;
      }
      end(cb) {
        this.log("ending");
        if (this.ending) {
          const err = new Error("Called end on pool more than once");
          return cb ? cb(err) : this.Promise.reject(err);
        }
        this.ending = true;
        const promised = promisify(this.Promise, cb);
        this._endCallback = promised.callback;
        this._pulseQueue();
        return promised.result;
      }
      get waitingCount() {
        return this._pendingQueue.length;
      }
      get idleCount() {
        return this._idle.length;
      }
      get expiredCount() {
        return this._clients.reduce((acc, client) => acc + (this._expired.has(client) ? 1 : 0), 0);
      }
      get totalCount() {
        return this._clients.length;
      }
    };
    module.exports = Pool3;
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/native/query.js
var require_query2 = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/native/query.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events").EventEmitter;
    var util2 = __require("util");
    var utils = require_utils();
    var NativeQuery = module.exports = function(config, values, callback) {
      EventEmitter.call(this);
      config = utils.normalizeQueryConfig(config, values, callback);
      this.text = config.text;
      this.values = config.values;
      this.name = config.name;
      this.queryMode = config.queryMode;
      this.callback = config.callback;
      this.state = "new";
      this._arrayMode = config.rowMode === "array";
      this._emitRowEvents = false;
      this.on(
        "newListener",
        function(event) {
          if (event === "row") this._emitRowEvents = true;
        }.bind(this)
      );
    };
    util2.inherits(NativeQuery, EventEmitter);
    var errorFieldMap = {
      sqlState: "code",
      statementPosition: "position",
      messagePrimary: "message",
      context: "where",
      schemaName: "schema",
      tableName: "table",
      columnName: "column",
      dataTypeName: "dataType",
      constraintName: "constraint",
      sourceFile: "file",
      sourceLine: "line",
      sourceFunction: "routine"
    };
    NativeQuery.prototype.handleError = function(err) {
      const fields = this.native.pq.resultErrorFields();
      if (fields) {
        for (const key in fields) {
          const normalizedFieldName = errorFieldMap[key] || key;
          err[normalizedFieldName] = fields[key];
        }
      }
      if (this.callback) {
        this.callback(err);
      } else {
        this.emit("error", err);
      }
      this.state = "error";
    };
    NativeQuery.prototype.then = function(onSuccess, onFailure) {
      return this._getPromise().then(onSuccess, onFailure);
    };
    NativeQuery.prototype.catch = function(callback) {
      return this._getPromise().catch(callback);
    };
    NativeQuery.prototype._getPromise = function() {
      if (this._promise) return this._promise;
      this._promise = new Promise(
        function(resolve, reject) {
          this._once("end", resolve);
          this._once("error", reject);
        }.bind(this)
      );
      return this._promise;
    };
    NativeQuery.prototype.submit = function(client) {
      this.state = "running";
      const self = this;
      this.native = client.native;
      client.native.arrayMode = this._arrayMode;
      let after = function(err, rows, results) {
        client.native.arrayMode = false;
        setImmediate(function() {
          self.emit("_done");
        });
        if (err) {
          return self.handleError(err);
        }
        if (self._emitRowEvents) {
          if (results.length > 1) {
            rows.forEach((rowOfRows, i) => {
              rowOfRows.forEach((row) => {
                self.emit("row", row, results[i]);
              });
            });
          } else {
            rows.forEach(function(row) {
              self.emit("row", row, results);
            });
          }
        }
        self.state = "end";
        self.emit("end", results);
        if (self.callback) {
          self.callback(null, results);
        }
      };
      if (process.domain) {
        after = process.domain.bind(after);
      }
      if (this.name) {
        if (this.name.length > 63) {
          console.error("Warning! Postgres only supports 63 characters for query names.");
          console.error("You supplied %s (%s)", this.name, this.name.length);
          console.error("This can cause conflicts and silent errors executing queries");
        }
        const values = (this.values || []).map(utils.prepareValue);
        if (client.namedQueries[this.name]) {
          if (this.text && client.namedQueries[this.name] !== this.text) {
            const err = new Error(`Prepared statements must be unique - '${this.name}' was used for a different statement`);
            return after(err);
          }
          return client.native.execute(this.name, values, after);
        }
        return client.native.prepare(this.name, this.text, values.length, function(err) {
          if (err) return after(err);
          client.namedQueries[self.name] = self.text;
          return self.native.execute(self.name, values, after);
        });
      } else if (this.values) {
        if (!Array.isArray(this.values)) {
          const err = new Error("Query values must be an array");
          return after(err);
        }
        const vals = this.values.map(utils.prepareValue);
        client.native.query(this.text, vals, after);
      } else if (this.queryMode === "extended") {
        client.native.query(this.text, [], after);
      } else {
        client.native.query(this.text, after);
      }
    };
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/native/client.js
var require_client2 = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/native/client.js"(exports, module) {
    "use strict";
    var Native;
    try {
      Native = __require("pg-native");
    } catch (e) {
      throw e;
    }
    var TypeOverrides2 = require_type_overrides();
    var EventEmitter = __require("events").EventEmitter;
    var util2 = __require("util");
    var ConnectionParameters = require_connection_parameters();
    var NativeQuery = require_query2();
    var Client2 = module.exports = function(config) {
      EventEmitter.call(this);
      config = config || {};
      this._Promise = config.Promise || global.Promise;
      this._types = new TypeOverrides2(config.types);
      this.native = new Native({
        types: this._types
      });
      this._queryQueue = [];
      this._ending = false;
      this._connecting = false;
      this._connected = false;
      this._queryable = true;
      const cp = this.connectionParameters = new ConnectionParameters(config);
      if (config.nativeConnectionString) cp.nativeConnectionString = config.nativeConnectionString;
      this.user = cp.user;
      Object.defineProperty(this, "password", {
        configurable: true,
        enumerable: false,
        writable: true,
        value: cp.password
      });
      this.database = cp.database;
      this.host = cp.host;
      this.port = cp.port;
      this.namedQueries = {};
    };
    Client2.Query = NativeQuery;
    util2.inherits(Client2, EventEmitter);
    Client2.prototype._errorAllQueries = function(err) {
      const enqueueError = (query) => {
        process.nextTick(() => {
          query.native = this.native;
          query.handleError(err);
        });
      };
      if (this._hasActiveQuery()) {
        enqueueError(this._activeQuery);
        this._activeQuery = null;
      }
      this._queryQueue.forEach(enqueueError);
      this._queryQueue.length = 0;
    };
    Client2.prototype._connect = function(cb) {
      const self = this;
      if (this._connecting) {
        process.nextTick(() => cb(new Error("Client has already been connected. You cannot reuse a client.")));
        return;
      }
      this._connecting = true;
      this.connectionParameters.getLibpqConnectionString(function(err, conString) {
        if (self.connectionParameters.nativeConnectionString) conString = self.connectionParameters.nativeConnectionString;
        if (err) return cb(err);
        self.native.connect(conString, function(err2) {
          if (err2) {
            self.native.end();
            return cb(err2);
          }
          self._connected = true;
          self.native.on("error", function(err3) {
            self._queryable = false;
            self._errorAllQueries(err3);
            self.emit("error", err3);
          });
          self.native.on("notification", function(msg) {
            self.emit("notification", {
              channel: msg.relname,
              payload: msg.extra
            });
          });
          self.emit("connect");
          self._pulseQueryQueue(true);
          cb();
        });
      });
    };
    Client2.prototype.connect = function(callback) {
      if (callback) {
        this._connect(callback);
        return;
      }
      return new this._Promise((resolve, reject) => {
        this._connect((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    };
    Client2.prototype.query = function(config, values, callback) {
      let query;
      let result;
      let readTimeout;
      let readTimeoutTimer;
      let queryCallback;
      if (config === null || config === void 0) {
        throw new TypeError("Client was passed a null or undefined query");
      } else if (typeof config.submit === "function") {
        readTimeout = config.query_timeout || this.connectionParameters.query_timeout;
        result = query = config;
        if (typeof values === "function") {
          config.callback = values;
        }
      } else {
        readTimeout = config.query_timeout || this.connectionParameters.query_timeout;
        query = new NativeQuery(config, values, callback);
        if (!query.callback) {
          let resolveOut, rejectOut;
          result = new this._Promise((resolve, reject) => {
            resolveOut = resolve;
            rejectOut = reject;
          }).catch((err) => {
            Error.captureStackTrace(err);
            throw err;
          });
          query.callback = (err, res) => err ? rejectOut(err) : resolveOut(res);
        }
      }
      if (readTimeout) {
        queryCallback = query.callback;
        readTimeoutTimer = setTimeout(() => {
          const error = new Error("Query read timeout");
          process.nextTick(() => {
            query.handleError(error, this.connection);
          });
          queryCallback(error);
          query.callback = () => {
          };
          const index2 = this._queryQueue.indexOf(query);
          if (index2 > -1) {
            this._queryQueue.splice(index2, 1);
          }
          this._pulseQueryQueue();
        }, readTimeout);
        query.callback = (err, res) => {
          clearTimeout(readTimeoutTimer);
          queryCallback(err, res);
        };
      }
      if (!this._queryable) {
        query.native = this.native;
        process.nextTick(() => {
          query.handleError(new Error("Client has encountered a connection error and is not queryable"));
        });
        return result;
      }
      if (this._ending) {
        query.native = this.native;
        process.nextTick(() => {
          query.handleError(new Error("Client was closed and is not queryable"));
        });
        return result;
      }
      this._queryQueue.push(query);
      this._pulseQueryQueue();
      return result;
    };
    Client2.prototype.end = function(cb) {
      const self = this;
      this._ending = true;
      if (!this._connected) {
        this.once("connect", this.end.bind(this, cb));
      }
      let result;
      if (!cb) {
        result = new this._Promise(function(resolve, reject) {
          cb = (err) => err ? reject(err) : resolve();
        });
      }
      this.native.end(function() {
        self._errorAllQueries(new Error("Connection terminated"));
        process.nextTick(() => {
          self.emit("end");
          if (cb) cb();
        });
      });
      return result;
    };
    Client2.prototype._hasActiveQuery = function() {
      return this._activeQuery && this._activeQuery.state !== "error" && this._activeQuery.state !== "end";
    };
    Client2.prototype._pulseQueryQueue = function(initialConnection) {
      if (!this._connected) {
        return;
      }
      if (this._hasActiveQuery()) {
        return;
      }
      const query = this._queryQueue.shift();
      if (!query) {
        if (!initialConnection) {
          this.emit("drain");
        }
        return;
      }
      this._activeQuery = query;
      query.submit(this);
      const self = this;
      query.once("_done", function() {
        self._pulseQueryQueue();
      });
    };
    Client2.prototype.cancel = function(query) {
      if (this._activeQuery === query) {
        this.native.cancel(function() {
        });
      } else if (this._queryQueue.indexOf(query) !== -1) {
        this._queryQueue.splice(this._queryQueue.indexOf(query), 1);
      }
    };
    Client2.prototype.ref = function() {
    };
    Client2.prototype.unref = function() {
    };
    Client2.prototype.setTypeParser = function(oid, format, parseFn) {
      return this._types.setTypeParser(oid, format, parseFn);
    };
    Client2.prototype.getTypeParser = function(oid, format) {
      return this._types.getTypeParser(oid, format);
    };
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/native/index.js
var require_native = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/native/index.js"(exports, module) {
    "use strict";
    module.exports = require_client2();
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/index.js
var require_lib2 = __commonJS({
  "node_modules/.pnpm/pg@8.16.3/node_modules/pg/lib/index.js"(exports, module) {
    "use strict";
    var Client2 = require_client();
    var defaults2 = require_defaults();
    var Connection2 = require_connection();
    var Result2 = require_result();
    var utils = require_utils();
    var Pool3 = require_pg_pool();
    var TypeOverrides2 = require_type_overrides();
    var { DatabaseError: DatabaseError2 } = require_dist();
    var { escapeIdentifier: escapeIdentifier2, escapeLiteral: escapeLiteral2 } = require_utils();
    var poolFactory = (Client3) => {
      return class BoundPool extends Pool3 {
        constructor(options) {
          super(options, Client3);
        }
      };
    };
    var PG = function(clientConstructor) {
      this.defaults = defaults2;
      this.Client = clientConstructor;
      this.Query = this.Client.Query;
      this.Pool = poolFactory(this.Client);
      this._pools = [];
      this.Connection = Connection2;
      this.types = require_pg_types();
      this.DatabaseError = DatabaseError2;
      this.TypeOverrides = TypeOverrides2;
      this.escapeIdentifier = escapeIdentifier2;
      this.escapeLiteral = escapeLiteral2;
      this.Result = Result2;
      this.utils = utils;
    };
    if (typeof process.env.NODE_PG_FORCE_NATIVE !== "undefined") {
      module.exports = new PG(require_native());
    } else {
      module.exports = new PG(Client2);
      Object.defineProperty(module.exports, "native", {
        configurable: true,
        enumerable: false,
        get() {
          let native = null;
          try {
            native = new PG(require_native());
          } catch (err) {
            if (err.code !== "MODULE_NOT_FOUND") {
              throw err;
            }
          }
          Object.defineProperty(module.exports, "native", {
            value: native
          });
          return native;
        }
      });
    }
  }
});

// node_modules/.pnpm/pg@8.16.3/node_modules/pg/esm/index.mjs
var import_lib = __toESM(require_lib2(), 1);
var Client = import_lib.default.Client;
var Pool = import_lib.default.Pool;
var Connection = import_lib.default.Connection;
var types = import_lib.default.types;
var Query = import_lib.default.Query;
var DatabaseError = import_lib.default.DatabaseError;
var escapeIdentifier = import_lib.default.escapeIdentifier;
var escapeLiteral = import_lib.default.escapeLiteral;
var Result = import_lib.default.Result;
var TypeOverrides = import_lib.default.TypeOverrides;
var defaults = import_lib.default.defaults;
var esm_default = import_lib.default;

// apps/worker/dist/index.js
import { execFile } from "child_process";
import fs2 from "fs/promises";
import os from "os";
import path2 from "path";
import fs3 from "fs";
import path3 from "path";
import fs5 from "fs";
import path5 from "path";
import { spawn } from "child_process";
import fs4 from "fs/promises";
import path4 from "path";
import fs7 from "fs/promises";
import path7 from "path";
import { spawn as spawn2 } from "child_process";
import fs6 from "fs/promises";
import path6 from "path";
import path8 from "path";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";
import { randomBytes as randomBytes2 } from "crypto";
import os2 from "os";
import fsSync from "fs";
import fs9 from "fs/promises";
import path10 from "path";
import fs8 from "fs/promises";
import path9 from "path";
var __defProp2 = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp2(target, name, { get: all[name], enumerable: true });
};
var schema_exports = {};
__export(schema_exports, {
  appSettings: () => appSettings,
  auditLogs: () => auditLogs,
  comments: () => comments,
  ideaStatusEnum: () => ideaStatusEnum,
  ideaTriages: () => ideaTriages,
  ideas: () => ideas,
  invites: () => invites,
  jobRuns: () => jobRuns,
  jobStatusEnum: () => jobStatusEnum,
  jobs: () => jobs,
  modelAccessRequests: () => modelAccessRequests,
  modelBindings: () => modelBindings,
  modelChannels: () => modelChannels,
  moduleStatusEnum: () => moduleStatusEnum,
  modules: () => modules,
  notifications: () => notifications,
  projectMembers: () => projectMembers,
  projectReviewers: () => projectReviewers,
  projectRoleEnum: () => projectRoleEnum,
  projectStatusEnum: () => projectStatusEnum,
  projects: () => projects,
  requirementStatusEnum: () => requirementStatusEnum,
  requirements: () => requirements,
  sessions: () => sessions,
  settings: () => settings,
  systemRoleEnum: () => systemRoleEnum,
  taskStatusEnum: () => taskStatusEnum,
  tasks: () => tasks,
  users: () => users
});
var entityKind = Symbol.for("drizzle:entityKind");
var hasOwnEntityKind = Symbol.for("drizzle:hasOwnEntityKind");
function is(value, type) {
  if (!value || typeof value !== "object") {
    return false;
  }
  if (value instanceof type) {
    return true;
  }
  if (!Object.prototype.hasOwnProperty.call(type, entityKind)) {
    throw new Error(
      `Class "${type.name ?? "<unknown>"}" doesn't look like a Drizzle entity. If this is incorrect and the class is provided by Drizzle, please report this as a bug.`
    );
  }
  let cls = Object.getPrototypeOf(value).constructor;
  if (cls) {
    while (cls) {
      if (entityKind in cls && cls[entityKind] === type[entityKind]) {
        return true;
      }
      cls = Object.getPrototypeOf(cls);
    }
  }
  return false;
}
var Column = class {
  constructor(table, config) {
    this.table = table;
    this.config = config;
    this.name = config.name;
    this.keyAsName = config.keyAsName;
    this.notNull = config.notNull;
    this.default = config.default;
    this.defaultFn = config.defaultFn;
    this.onUpdateFn = config.onUpdateFn;
    this.hasDefault = config.hasDefault;
    this.primary = config.primaryKey;
    this.isUnique = config.isUnique;
    this.uniqueName = config.uniqueName;
    this.uniqueType = config.uniqueType;
    this.dataType = config.dataType;
    this.columnType = config.columnType;
    this.generated = config.generated;
    this.generatedIdentity = config.generatedIdentity;
  }
  static [entityKind] = "Column";
  name;
  keyAsName;
  primary;
  notNull;
  default;
  defaultFn;
  onUpdateFn;
  hasDefault;
  isUnique;
  uniqueName;
  uniqueType;
  dataType;
  columnType;
  enumValues = void 0;
  generated = void 0;
  generatedIdentity = void 0;
  config;
  mapFromDriverValue(value) {
    return value;
  }
  mapToDriverValue(value) {
    return value;
  }
  // ** @internal */
  shouldDisableInsert() {
    return this.config.generated !== void 0 && this.config.generated.type !== "byDefault";
  }
};
var ColumnBuilder = class {
  static [entityKind] = "ColumnBuilder";
  config;
  constructor(name, dataType, columnType) {
    this.config = {
      name,
      keyAsName: name === "",
      notNull: false,
      default: void 0,
      hasDefault: false,
      primaryKey: false,
      isUnique: false,
      uniqueName: void 0,
      uniqueType: void 0,
      dataType,
      columnType,
      generated: void 0
    };
  }
  /**
   * Changes the data type of the column. Commonly used with `json` columns. Also, useful for branded types.
   *
   * @example
   * ```ts
   * const users = pgTable('users', {
   * 	id: integer('id').$type<UserId>().primaryKey(),
   * 	details: json('details').$type<UserDetails>().notNull(),
   * });
   * ```
   */
  $type() {
    return this;
  }
  /**
   * Adds a `not null` clause to the column definition.
   *
   * Affects the `select` model of the table - columns *without* `not null` will be nullable on select.
   */
  notNull() {
    this.config.notNull = true;
    return this;
  }
  /**
   * Adds a `default <value>` clause to the column definition.
   *
   * Affects the `insert` model of the table - columns *with* `default` are optional on insert.
   *
   * If you need to set a dynamic default value, use {@link $defaultFn} instead.
   */
  default(value) {
    this.config.default = value;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Adds a dynamic default value to the column.
   * The function will be called when the row is inserted, and the returned value will be used as the column value.
   *
   * **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
   */
  $defaultFn(fn) {
    this.config.defaultFn = fn;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Alias for {@link $defaultFn}.
   */
  $default = this.$defaultFn;
  /**
   * Adds a dynamic update value to the column.
   * The function will be called when the row is updated, and the returned value will be used as the column value if none is provided.
   * If no `default` (or `$defaultFn`) value is provided, the function will be called when the row is inserted as well, and the returned value will be used as the column value.
   *
   * **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
   */
  $onUpdateFn(fn) {
    this.config.onUpdateFn = fn;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Alias for {@link $onUpdateFn}.
   */
  $onUpdate = this.$onUpdateFn;
  /**
   * Adds a `primary key` clause to the column definition. This implicitly makes the column `not null`.
   *
   * In SQLite, `integer primary key` implicitly makes the column auto-incrementing.
   */
  primaryKey() {
    this.config.primaryKey = true;
    this.config.notNull = true;
    return this;
  }
  /** @internal Sets the name of the column to the key within the table definition if a name was not given. */
  setName(name) {
    if (this.config.name !== "") return;
    this.config.name = name;
  }
};
var TableName = Symbol.for("drizzle:Name");
var ForeignKeyBuilder = class {
  static [entityKind] = "PgForeignKeyBuilder";
  /** @internal */
  reference;
  /** @internal */
  _onUpdate = "no action";
  /** @internal */
  _onDelete = "no action";
  constructor(config, actions) {
    this.reference = () => {
      const { name, columns, foreignColumns } = config();
      return { name, columns, foreignTable: foreignColumns[0].table, foreignColumns };
    };
    if (actions) {
      this._onUpdate = actions.onUpdate;
      this._onDelete = actions.onDelete;
    }
  }
  onUpdate(action) {
    this._onUpdate = action === void 0 ? "no action" : action;
    return this;
  }
  onDelete(action) {
    this._onDelete = action === void 0 ? "no action" : action;
    return this;
  }
  /** @internal */
  build(table) {
    return new ForeignKey(table, this);
  }
};
var ForeignKey = class {
  constructor(table, builder) {
    this.table = table;
    this.reference = builder.reference;
    this.onUpdate = builder._onUpdate;
    this.onDelete = builder._onDelete;
  }
  static [entityKind] = "PgForeignKey";
  reference;
  onUpdate;
  onDelete;
  getName() {
    const { name, columns, foreignColumns } = this.reference();
    const columnNames = columns.map((column) => column.name);
    const foreignColumnNames = foreignColumns.map((column) => column.name);
    const chunks = [
      this.table[TableName],
      ...columnNames,
      foreignColumns[0].table[TableName],
      ...foreignColumnNames
    ];
    return name ?? `${chunks.join("_")}_fk`;
  }
};
function iife(fn, ...args) {
  return fn(...args);
}
function uniqueKeyName(table, columns) {
  return `${table[TableName]}_${columns.join("_")}_unique`;
}
var UniqueConstraintBuilder = class {
  constructor(columns, name) {
    this.name = name;
    this.columns = columns;
  }
  static [entityKind] = "PgUniqueConstraintBuilder";
  /** @internal */
  columns;
  /** @internal */
  nullsNotDistinctConfig = false;
  nullsNotDistinct() {
    this.nullsNotDistinctConfig = true;
    return this;
  }
  /** @internal */
  build(table) {
    return new UniqueConstraint(table, this.columns, this.nullsNotDistinctConfig, this.name);
  }
};
var UniqueOnConstraintBuilder = class {
  static [entityKind] = "PgUniqueOnConstraintBuilder";
  /** @internal */
  name;
  constructor(name) {
    this.name = name;
  }
  on(...columns) {
    return new UniqueConstraintBuilder(columns, this.name);
  }
};
var UniqueConstraint = class {
  constructor(table, columns, nullsNotDistinct, name) {
    this.table = table;
    this.columns = columns;
    this.name = name ?? uniqueKeyName(this.table, this.columns.map((column) => column.name));
    this.nullsNotDistinct = nullsNotDistinct;
  }
  static [entityKind] = "PgUniqueConstraint";
  columns;
  name;
  nullsNotDistinct = false;
  getName() {
    return this.name;
  }
};
function parsePgArrayValue(arrayString, startFrom, inQuotes) {
  for (let i = startFrom; i < arrayString.length; i++) {
    const char2 = arrayString[i];
    if (char2 === "\\") {
      i++;
      continue;
    }
    if (char2 === '"') {
      return [arrayString.slice(startFrom, i).replace(/\\/g, ""), i + 1];
    }
    if (inQuotes) {
      continue;
    }
    if (char2 === "," || char2 === "}") {
      return [arrayString.slice(startFrom, i).replace(/\\/g, ""), i];
    }
  }
  return [arrayString.slice(startFrom).replace(/\\/g, ""), arrayString.length];
}
function parsePgNestedArray(arrayString, startFrom = 0) {
  const result = [];
  let i = startFrom;
  let lastCharIsComma = false;
  while (i < arrayString.length) {
    const char2 = arrayString[i];
    if (char2 === ",") {
      if (lastCharIsComma || i === startFrom) {
        result.push("");
      }
      lastCharIsComma = true;
      i++;
      continue;
    }
    lastCharIsComma = false;
    if (char2 === "\\") {
      i += 2;
      continue;
    }
    if (char2 === '"') {
      const [value2, startFrom2] = parsePgArrayValue(arrayString, i + 1, true);
      result.push(value2);
      i = startFrom2;
      continue;
    }
    if (char2 === "}") {
      return [result, i + 1];
    }
    if (char2 === "{") {
      const [value2, startFrom2] = parsePgNestedArray(arrayString, i + 1);
      result.push(value2);
      i = startFrom2;
      continue;
    }
    const [value, newStartFrom] = parsePgArrayValue(arrayString, i, false);
    result.push(value);
    i = newStartFrom;
  }
  return [result, i];
}
function parsePgArray(arrayString) {
  const [result] = parsePgNestedArray(arrayString, 1);
  return result;
}
function makePgArray(array) {
  return `{${array.map((item) => {
    if (Array.isArray(item)) {
      return makePgArray(item);
    }
    if (typeof item === "string") {
      return `"${item.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    }
    return `${item}`;
  }).join(",")}}`;
}
var PgColumnBuilder = class extends ColumnBuilder {
  foreignKeyConfigs = [];
  static [entityKind] = "PgColumnBuilder";
  array(size) {
    return new PgArrayBuilder(this.config.name, this, size);
  }
  references(ref, actions = {}) {
    this.foreignKeyConfigs.push({ ref, actions });
    return this;
  }
  unique(name, config) {
    this.config.isUnique = true;
    this.config.uniqueName = name;
    this.config.uniqueType = config?.nulls;
    return this;
  }
  generatedAlwaysAs(as) {
    this.config.generated = {
      as,
      type: "always",
      mode: "stored"
    };
    return this;
  }
  /** @internal */
  buildForeignKeys(column, table) {
    return this.foreignKeyConfigs.map(({ ref, actions }) => {
      return iife(
        (ref2, actions2) => {
          const builder = new ForeignKeyBuilder(() => {
            const foreignColumn = ref2();
            return { columns: [column], foreignColumns: [foreignColumn] };
          });
          if (actions2.onUpdate) {
            builder.onUpdate(actions2.onUpdate);
          }
          if (actions2.onDelete) {
            builder.onDelete(actions2.onDelete);
          }
          return builder.build(table);
        },
        ref,
        actions
      );
    });
  }
  /** @internal */
  buildExtraConfigColumn(table) {
    return new ExtraConfigColumn(table, this.config);
  }
};
var PgColumn = class extends Column {
  constructor(table, config) {
    if (!config.uniqueName) {
      config.uniqueName = uniqueKeyName(table, [config.name]);
    }
    super(table, config);
    this.table = table;
  }
  static [entityKind] = "PgColumn";
};
var ExtraConfigColumn = class extends PgColumn {
  static [entityKind] = "ExtraConfigColumn";
  getSQLType() {
    return this.getSQLType();
  }
  indexConfig = {
    order: this.config.order ?? "asc",
    nulls: this.config.nulls ?? "last",
    opClass: this.config.opClass
  };
  defaultConfig = {
    order: "asc",
    nulls: "last",
    opClass: void 0
  };
  asc() {
    this.indexConfig.order = "asc";
    return this;
  }
  desc() {
    this.indexConfig.order = "desc";
    return this;
  }
  nullsFirst() {
    this.indexConfig.nulls = "first";
    return this;
  }
  nullsLast() {
    this.indexConfig.nulls = "last";
    return this;
  }
  /**
   * ### PostgreSQL documentation quote
   *
   * > An operator class with optional parameters can be specified for each column of an index.
   * The operator class identifies the operators to be used by the index for that column.
   * For example, a B-tree index on four-byte integers would use the int4_ops class;
   * this operator class includes comparison functions for four-byte integers.
   * In practice the default operator class for the column's data type is usually sufficient.
   * The main point of having operator classes is that for some data types, there could be more than one meaningful ordering.
   * For example, we might want to sort a complex-number data type either by absolute value or by real part.
   * We could do this by defining two operator classes for the data type and then selecting the proper class when creating an index.
   * More information about operator classes check:
   *
   * ### Useful links
   * https://www.postgresql.org/docs/current/sql-createindex.html
   *
   * https://www.postgresql.org/docs/current/indexes-opclass.html
   *
   * https://www.postgresql.org/docs/current/xindex.html
   *
   * ### Additional types
   * If you have the `pg_vector` extension installed in your database, you can use the
   * `vector_l2_ops`, `vector_ip_ops`, `vector_cosine_ops`, `vector_l1_ops`, `bit_hamming_ops`, `bit_jaccard_ops`, `halfvec_l2_ops`, `sparsevec_l2_ops` options, which are predefined types.
   *
   * **You can always specify any string you want in the operator class, in case Drizzle doesn't have it natively in its types**
   *
   * @param opClass
   * @returns
   */
  op(opClass) {
    this.indexConfig.opClass = opClass;
    return this;
  }
};
var IndexedColumn = class {
  static [entityKind] = "IndexedColumn";
  constructor(name, keyAsName, type, indexConfig) {
    this.name = name;
    this.keyAsName = keyAsName;
    this.type = type;
    this.indexConfig = indexConfig;
  }
  name;
  keyAsName;
  type;
  indexConfig;
};
var PgArrayBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgArrayBuilder";
  constructor(name, baseBuilder, size) {
    super(name, "array", "PgArray");
    this.config.baseBuilder = baseBuilder;
    this.config.size = size;
  }
  /** @internal */
  build(table) {
    const baseColumn = this.config.baseBuilder.build(table);
    return new PgArray(
      table,
      this.config,
      baseColumn
    );
  }
};
var PgArray = class _PgArray extends PgColumn {
  constructor(table, config, baseColumn, range) {
    super(table, config);
    this.baseColumn = baseColumn;
    this.range = range;
    this.size = config.size;
  }
  size;
  static [entityKind] = "PgArray";
  getSQLType() {
    return `${this.baseColumn.getSQLType()}[${typeof this.size === "number" ? this.size : ""}]`;
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      value = parsePgArray(value);
    }
    return value.map((v) => this.baseColumn.mapFromDriverValue(v));
  }
  mapToDriverValue(value, isNestedArray = false) {
    const a = value.map(
      (v) => v === null ? null : is(this.baseColumn, _PgArray) ? this.baseColumn.mapToDriverValue(v, true) : this.baseColumn.mapToDriverValue(v)
    );
    if (isNestedArray) return a;
    return makePgArray(a);
  }
};
var PgEnumObjectColumnBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgEnumObjectColumnBuilder";
  constructor(name, enumInstance) {
    super(name, "string", "PgEnumObjectColumn");
    this.config.enum = enumInstance;
  }
  /** @internal */
  build(table) {
    return new PgEnumObjectColumn(
      table,
      this.config
    );
  }
};
var PgEnumObjectColumn = class extends PgColumn {
  static [entityKind] = "PgEnumObjectColumn";
  enum;
  enumValues = this.config.enum.enumValues;
  constructor(table, config) {
    super(table, config);
    this.enum = config.enum;
  }
  getSQLType() {
    return this.enum.enumName;
  }
};
var isPgEnumSym = Symbol.for("drizzle:isPgEnum");
function isPgEnum(obj) {
  return !!obj && typeof obj === "function" && isPgEnumSym in obj && obj[isPgEnumSym] === true;
}
var PgEnumColumnBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgEnumColumnBuilder";
  constructor(name, enumInstance) {
    super(name, "string", "PgEnumColumn");
    this.config.enum = enumInstance;
  }
  /** @internal */
  build(table) {
    return new PgEnumColumn(
      table,
      this.config
    );
  }
};
var PgEnumColumn = class extends PgColumn {
  static [entityKind] = "PgEnumColumn";
  enum = this.config.enum;
  enumValues = this.config.enum.enumValues;
  constructor(table, config) {
    super(table, config);
    this.enum = config.enum;
  }
  getSQLType() {
    return this.enum.enumName;
  }
};
function pgEnum(enumName, input) {
  return Array.isArray(input) ? pgEnumWithSchema(enumName, [...input], void 0) : pgEnumObjectWithSchema(enumName, input, void 0);
}
function pgEnumWithSchema(enumName, values, schema) {
  const enumInstance = Object.assign(
    (name) => new PgEnumColumnBuilder(name ?? "", enumInstance),
    {
      enumName,
      enumValues: values,
      schema,
      [isPgEnumSym]: true
    }
  );
  return enumInstance;
}
function pgEnumObjectWithSchema(enumName, values, schema) {
  const enumInstance = Object.assign(
    (name) => new PgEnumObjectColumnBuilder(name ?? "", enumInstance),
    {
      enumName,
      enumValues: Object.values(values),
      schema,
      [isPgEnumSym]: true
    }
  );
  return enumInstance;
}
var Subquery = class {
  static [entityKind] = "Subquery";
  constructor(sql2, fields, alias, isWith = false, usedTables = []) {
    this._ = {
      brand: "Subquery",
      sql: sql2,
      selectedFields: fields,
      alias,
      isWith,
      usedTables
    };
  }
  // getSQL(): SQL<unknown> {
  // 	return new SQL([this]);
  // }
};
var WithSubquery = class extends Subquery {
  static [entityKind] = "WithSubquery";
};
var version = "0.44.5";
var otel;
var rawTracer;
var tracer = {
  startActiveSpan(name, fn) {
    if (!otel) {
      return fn();
    }
    if (!rawTracer) {
      rawTracer = otel.trace.getTracer("drizzle-orm", version);
    }
    return iife(
      (otel2, rawTracer2) => rawTracer2.startActiveSpan(
        name,
        (span) => {
          try {
            return fn(span);
          } catch (e) {
            span.setStatus({
              code: otel2.SpanStatusCode.ERROR,
              message: e instanceof Error ? e.message : "Unknown error"
              // eslint-disable-line no-instanceof/no-instanceof
            });
            throw e;
          } finally {
            span.end();
          }
        }
      ),
      otel,
      rawTracer
    );
  }
};
var ViewBaseConfig = Symbol.for("drizzle:ViewBaseConfig");
var Schema = Symbol.for("drizzle:Schema");
var Columns = Symbol.for("drizzle:Columns");
var ExtraConfigColumns = Symbol.for("drizzle:ExtraConfigColumns");
var OriginalName = Symbol.for("drizzle:OriginalName");
var BaseName = Symbol.for("drizzle:BaseName");
var IsAlias = Symbol.for("drizzle:IsAlias");
var ExtraConfigBuilder = Symbol.for("drizzle:ExtraConfigBuilder");
var IsDrizzleTable = Symbol.for("drizzle:IsDrizzleTable");
var Table = class {
  static [entityKind] = "Table";
  /** @internal */
  static Symbol = {
    Name: TableName,
    Schema,
    OriginalName,
    Columns,
    ExtraConfigColumns,
    BaseName,
    IsAlias,
    ExtraConfigBuilder
  };
  /**
   * @internal
   * Can be changed if the table is aliased.
   */
  [TableName];
  /**
   * @internal
   * Used to store the original name of the table, before any aliasing.
   */
  [OriginalName];
  /** @internal */
  [Schema];
  /** @internal */
  [Columns];
  /** @internal */
  [ExtraConfigColumns];
  /**
   *  @internal
   * Used to store the table name before the transformation via the `tableCreator` functions.
   */
  [BaseName];
  /** @internal */
  [IsAlias] = false;
  /** @internal */
  [IsDrizzleTable] = true;
  /** @internal */
  [ExtraConfigBuilder] = void 0;
  constructor(name, schema, baseName) {
    this[TableName] = this[OriginalName] = name;
    this[Schema] = schema;
    this[BaseName] = baseName;
  }
};
function getTableName(table) {
  return table[TableName];
}
function getTableUniqueName(table) {
  return `${table[Schema] ?? "public"}.${table[TableName]}`;
}
var FakePrimitiveParam = class {
  static [entityKind] = "FakePrimitiveParam";
};
function isSQLWrapper(value) {
  return value !== null && value !== void 0 && typeof value.getSQL === "function";
}
function mergeQueries(queries) {
  const result = { sql: "", params: [] };
  for (const query of queries) {
    result.sql += query.sql;
    result.params.push(...query.params);
    if (query.typings?.length) {
      if (!result.typings) {
        result.typings = [];
      }
      result.typings.push(...query.typings);
    }
  }
  return result;
}
var StringChunk = class {
  static [entityKind] = "StringChunk";
  value;
  constructor(value) {
    this.value = Array.isArray(value) ? value : [value];
  }
  getSQL() {
    return new SQL([this]);
  }
};
var SQL = class _SQL {
  constructor(queryChunks) {
    this.queryChunks = queryChunks;
    for (const chunk of queryChunks) {
      if (is(chunk, Table)) {
        const schemaName = chunk[Table.Symbol.Schema];
        this.usedTables.push(
          schemaName === void 0 ? chunk[Table.Symbol.Name] : schemaName + "." + chunk[Table.Symbol.Name]
        );
      }
    }
  }
  static [entityKind] = "SQL";
  /** @internal */
  decoder = noopDecoder;
  shouldInlineParams = false;
  /** @internal */
  usedTables = [];
  append(query) {
    this.queryChunks.push(...query.queryChunks);
    return this;
  }
  toQuery(config) {
    return tracer.startActiveSpan("drizzle.buildSQL", (span) => {
      const query = this.buildQueryFromSourceParams(this.queryChunks, config);
      span?.setAttributes({
        "drizzle.query.text": query.sql,
        "drizzle.query.params": JSON.stringify(query.params)
      });
      return query;
    });
  }
  buildQueryFromSourceParams(chunks, _config) {
    const config = Object.assign({}, _config, {
      inlineParams: _config.inlineParams || this.shouldInlineParams,
      paramStartIndex: _config.paramStartIndex || { value: 0 }
    });
    const {
      casing,
      escapeName,
      escapeParam,
      prepareTyping,
      inlineParams,
      paramStartIndex
    } = config;
    return mergeQueries(chunks.map((chunk) => {
      if (is(chunk, StringChunk)) {
        return { sql: chunk.value.join(""), params: [] };
      }
      if (is(chunk, Name)) {
        return { sql: escapeName(chunk.value), params: [] };
      }
      if (chunk === void 0) {
        return { sql: "", params: [] };
      }
      if (Array.isArray(chunk)) {
        const result = [new StringChunk("(")];
        for (const [i, p] of chunk.entries()) {
          result.push(p);
          if (i < chunk.length - 1) {
            result.push(new StringChunk(", "));
          }
        }
        result.push(new StringChunk(")"));
        return this.buildQueryFromSourceParams(result, config);
      }
      if (is(chunk, _SQL)) {
        return this.buildQueryFromSourceParams(chunk.queryChunks, {
          ...config,
          inlineParams: inlineParams || chunk.shouldInlineParams
        });
      }
      if (is(chunk, Table)) {
        const schemaName = chunk[Table.Symbol.Schema];
        const tableName = chunk[Table.Symbol.Name];
        return {
          sql: schemaName === void 0 || chunk[IsAlias] ? escapeName(tableName) : escapeName(schemaName) + "." + escapeName(tableName),
          params: []
        };
      }
      if (is(chunk, Column)) {
        const columnName = casing.getColumnCasing(chunk);
        if (_config.invokeSource === "indexes") {
          return { sql: escapeName(columnName), params: [] };
        }
        const schemaName = chunk.table[Table.Symbol.Schema];
        return {
          sql: chunk.table[IsAlias] || schemaName === void 0 ? escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName) : escapeName(schemaName) + "." + escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName),
          params: []
        };
      }
      if (is(chunk, View)) {
        const schemaName = chunk[ViewBaseConfig].schema;
        const viewName = chunk[ViewBaseConfig].name;
        return {
          sql: schemaName === void 0 || chunk[ViewBaseConfig].isAlias ? escapeName(viewName) : escapeName(schemaName) + "." + escapeName(viewName),
          params: []
        };
      }
      if (is(chunk, Param)) {
        if (is(chunk.value, Placeholder)) {
          return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
        }
        const mappedValue = chunk.value === null ? null : chunk.encoder.mapToDriverValue(chunk.value);
        if (is(mappedValue, _SQL)) {
          return this.buildQueryFromSourceParams([mappedValue], config);
        }
        if (inlineParams) {
          return { sql: this.mapInlineParam(mappedValue, config), params: [] };
        }
        let typings = ["none"];
        if (prepareTyping) {
          typings = [prepareTyping(chunk.encoder)];
        }
        return { sql: escapeParam(paramStartIndex.value++, mappedValue), params: [mappedValue], typings };
      }
      if (is(chunk, Placeholder)) {
        return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
      }
      if (is(chunk, _SQL.Aliased) && chunk.fieldAlias !== void 0) {
        return { sql: escapeName(chunk.fieldAlias), params: [] };
      }
      if (is(chunk, Subquery)) {
        if (chunk._.isWith) {
          return { sql: escapeName(chunk._.alias), params: [] };
        }
        return this.buildQueryFromSourceParams([
          new StringChunk("("),
          chunk._.sql,
          new StringChunk(") "),
          new Name(chunk._.alias)
        ], config);
      }
      if (isPgEnum(chunk)) {
        if (chunk.schema) {
          return { sql: escapeName(chunk.schema) + "." + escapeName(chunk.enumName), params: [] };
        }
        return { sql: escapeName(chunk.enumName), params: [] };
      }
      if (isSQLWrapper(chunk)) {
        if (chunk.shouldOmitSQLParens?.()) {
          return this.buildQueryFromSourceParams([chunk.getSQL()], config);
        }
        return this.buildQueryFromSourceParams([
          new StringChunk("("),
          chunk.getSQL(),
          new StringChunk(")")
        ], config);
      }
      if (inlineParams) {
        return { sql: this.mapInlineParam(chunk, config), params: [] };
      }
      return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
    }));
  }
  mapInlineParam(chunk, { escapeString }) {
    if (chunk === null) {
      return "null";
    }
    if (typeof chunk === "number" || typeof chunk === "boolean") {
      return chunk.toString();
    }
    if (typeof chunk === "string") {
      return escapeString(chunk);
    }
    if (typeof chunk === "object") {
      const mappedValueAsString = chunk.toString();
      if (mappedValueAsString === "[object Object]") {
        return escapeString(JSON.stringify(chunk));
      }
      return escapeString(mappedValueAsString);
    }
    throw new Error("Unexpected param value: " + chunk);
  }
  getSQL() {
    return this;
  }
  as(alias) {
    if (alias === void 0) {
      return this;
    }
    return new _SQL.Aliased(this, alias);
  }
  mapWith(decoder) {
    this.decoder = typeof decoder === "function" ? { mapFromDriverValue: decoder } : decoder;
    return this;
  }
  inlineParams() {
    this.shouldInlineParams = true;
    return this;
  }
  /**
   * This method is used to conditionally include a part of the query.
   *
   * @param condition - Condition to check
   * @returns itself if the condition is `true`, otherwise `undefined`
   */
  if(condition) {
    return condition ? this : void 0;
  }
};
var Name = class {
  constructor(value) {
    this.value = value;
  }
  static [entityKind] = "Name";
  brand;
  getSQL() {
    return new SQL([this]);
  }
};
function isDriverValueEncoder(value) {
  return typeof value === "object" && value !== null && "mapToDriverValue" in value && typeof value.mapToDriverValue === "function";
}
var noopDecoder = {
  mapFromDriverValue: (value) => value
};
var noopEncoder = {
  mapToDriverValue: (value) => value
};
var noopMapper = {
  ...noopDecoder,
  ...noopEncoder
};
var Param = class {
  /**
   * @param value - Parameter value
   * @param encoder - Encoder to convert the value to a driver parameter
   */
  constructor(value, encoder = noopEncoder) {
    this.value = value;
    this.encoder = encoder;
  }
  static [entityKind] = "Param";
  brand;
  getSQL() {
    return new SQL([this]);
  }
};
function sql(strings, ...params) {
  const queryChunks = [];
  if (params.length > 0 || strings.length > 0 && strings[0] !== "") {
    queryChunks.push(new StringChunk(strings[0]));
  }
  for (const [paramIndex, param2] of params.entries()) {
    queryChunks.push(param2, new StringChunk(strings[paramIndex + 1]));
  }
  return new SQL(queryChunks);
}
((sql2) => {
  function empty() {
    return new SQL([]);
  }
  sql2.empty = empty;
  function fromList(list) {
    return new SQL(list);
  }
  sql2.fromList = fromList;
  function raw(str) {
    return new SQL([new StringChunk(str)]);
  }
  sql2.raw = raw;
  function join(chunks, separator) {
    const result = [];
    for (const [i, chunk] of chunks.entries()) {
      if (i > 0 && separator !== void 0) {
        result.push(separator);
      }
      result.push(chunk);
    }
    return new SQL(result);
  }
  sql2.join = join;
  function identifier(value) {
    return new Name(value);
  }
  sql2.identifier = identifier;
  function placeholder2(name2) {
    return new Placeholder(name2);
  }
  sql2.placeholder = placeholder2;
  function param2(value, encoder) {
    return new Param(value, encoder);
  }
  sql2.param = param2;
})(sql || (sql = {}));
((SQL2) => {
  class Aliased {
    constructor(sql2, fieldAlias) {
      this.sql = sql2;
      this.fieldAlias = fieldAlias;
    }
    static [entityKind] = "SQL.Aliased";
    /** @internal */
    isSelectionField = false;
    getSQL() {
      return this.sql;
    }
    /** @internal */
    clone() {
      return new Aliased(this.sql, this.fieldAlias);
    }
  }
  SQL2.Aliased = Aliased;
})(SQL || (SQL = {}));
var Placeholder = class {
  constructor(name2) {
    this.name = name2;
  }
  static [entityKind] = "Placeholder";
  getSQL() {
    return new SQL([this]);
  }
};
function fillPlaceholders(params, values) {
  return params.map((p) => {
    if (is(p, Placeholder)) {
      if (!(p.name in values)) {
        throw new Error(`No value for placeholder "${p.name}" was provided`);
      }
      return values[p.name];
    }
    if (is(p, Param) && is(p.value, Placeholder)) {
      if (!(p.value.name in values)) {
        throw new Error(`No value for placeholder "${p.value.name}" was provided`);
      }
      return p.encoder.mapToDriverValue(values[p.value.name]);
    }
    return p;
  });
}
var IsDrizzleView = Symbol.for("drizzle:IsDrizzleView");
var View = class {
  static [entityKind] = "View";
  /** @internal */
  [ViewBaseConfig];
  /** @internal */
  [IsDrizzleView] = true;
  constructor({ name: name2, schema, selectedFields, query }) {
    this[ViewBaseConfig] = {
      name: name2,
      originalName: name2,
      schema,
      selectedFields,
      query,
      isExisting: !query,
      isAlias: false
    };
  }
  getSQL() {
    return new SQL([this]);
  }
};
Column.prototype.getSQL = function() {
  return new SQL([this]);
};
Table.prototype.getSQL = function() {
  return new SQL([this]);
};
Subquery.prototype.getSQL = function() {
  return new SQL([this]);
};
var ColumnAliasProxyHandler = class {
  constructor(table) {
    this.table = table;
  }
  static [entityKind] = "ColumnAliasProxyHandler";
  get(columnObj, prop) {
    if (prop === "table") {
      return this.table;
    }
    return columnObj[prop];
  }
};
var TableAliasProxyHandler = class {
  constructor(alias, replaceOriginalName) {
    this.alias = alias;
    this.replaceOriginalName = replaceOriginalName;
  }
  static [entityKind] = "TableAliasProxyHandler";
  get(target, prop) {
    if (prop === Table.Symbol.IsAlias) {
      return true;
    }
    if (prop === Table.Symbol.Name) {
      return this.alias;
    }
    if (this.replaceOriginalName && prop === Table.Symbol.OriginalName) {
      return this.alias;
    }
    if (prop === ViewBaseConfig) {
      return {
        ...target[ViewBaseConfig],
        name: this.alias,
        isAlias: true
      };
    }
    if (prop === Table.Symbol.Columns) {
      const columns = target[Table.Symbol.Columns];
      if (!columns) {
        return columns;
      }
      const proxiedColumns = {};
      Object.keys(columns).map((key) => {
        proxiedColumns[key] = new Proxy(
          columns[key],
          new ColumnAliasProxyHandler(new Proxy(target, this))
        );
      });
      return proxiedColumns;
    }
    const value = target[prop];
    if (is(value, Column)) {
      return new Proxy(value, new ColumnAliasProxyHandler(new Proxy(target, this)));
    }
    return value;
  }
};
var RelationTableAliasProxyHandler = class {
  constructor(alias) {
    this.alias = alias;
  }
  static [entityKind] = "RelationTableAliasProxyHandler";
  get(target, prop) {
    if (prop === "sourceTable") {
      return aliasedTable(target.sourceTable, this.alias);
    }
    return target[prop];
  }
};
function aliasedTable(table, tableAlias) {
  return new Proxy(table, new TableAliasProxyHandler(tableAlias, false));
}
function aliasedTableColumn(column, tableAlias) {
  return new Proxy(
    column,
    new ColumnAliasProxyHandler(new Proxy(column.table, new TableAliasProxyHandler(tableAlias, false)))
  );
}
function mapColumnsInAliasedSQLToAlias(query, alias) {
  return new SQL.Aliased(mapColumnsInSQLToAlias(query.sql, alias), query.fieldAlias);
}
function mapColumnsInSQLToAlias(query, alias) {
  return sql.join(query.queryChunks.map((c) => {
    if (is(c, Column)) {
      return aliasedTableColumn(c, alias);
    }
    if (is(c, SQL)) {
      return mapColumnsInSQLToAlias(c, alias);
    }
    if (is(c, SQL.Aliased)) {
      return mapColumnsInAliasedSQLToAlias(c, alias);
    }
    return c;
  }));
}
function mapResultRow(columns, row, joinsNotNullableMap) {
  const nullifyMap = {};
  const result = columns.reduce(
    (result2, { path: path11, field }, columnIndex) => {
      let decoder;
      if (is(field, Column)) {
        decoder = field;
      } else if (is(field, SQL)) {
        decoder = field.decoder;
      } else {
        decoder = field.sql.decoder;
      }
      let node = result2;
      for (const [pathChunkIndex, pathChunk] of path11.entries()) {
        if (pathChunkIndex < path11.length - 1) {
          if (!(pathChunk in node)) {
            node[pathChunk] = {};
          }
          node = node[pathChunk];
        } else {
          const rawValue = row[columnIndex];
          const value = node[pathChunk] = rawValue === null ? null : decoder.mapFromDriverValue(rawValue);
          if (joinsNotNullableMap && is(field, Column) && path11.length === 2) {
            const objectName = path11[0];
            if (!(objectName in nullifyMap)) {
              nullifyMap[objectName] = value === null ? getTableName(field.table) : false;
            } else if (typeof nullifyMap[objectName] === "string" && nullifyMap[objectName] !== getTableName(field.table)) {
              nullifyMap[objectName] = false;
            }
          }
        }
      }
      return result2;
    },
    {}
  );
  if (joinsNotNullableMap && Object.keys(nullifyMap).length > 0) {
    for (const [objectName, tableName] of Object.entries(nullifyMap)) {
      if (typeof tableName === "string" && !joinsNotNullableMap[tableName]) {
        result[objectName] = null;
      }
    }
  }
  return result;
}
function orderSelectedFields(fields, pathPrefix) {
  return Object.entries(fields).reduce((result, [name, field]) => {
    if (typeof name !== "string") {
      return result;
    }
    const newPath = pathPrefix ? [...pathPrefix, name] : [name];
    if (is(field, Column) || is(field, SQL) || is(field, SQL.Aliased)) {
      result.push({ path: newPath, field });
    } else if (is(field, Table)) {
      result.push(...orderSelectedFields(field[Table.Symbol.Columns], newPath));
    } else {
      result.push(...orderSelectedFields(field, newPath));
    }
    return result;
  }, []);
}
function haveSameKeys(left, right) {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) {
    return false;
  }
  for (const [index2, key] of leftKeys.entries()) {
    if (key !== rightKeys[index2]) {
      return false;
    }
  }
  return true;
}
function mapUpdateSet(table, values) {
  const entries = Object.entries(values).filter(([, value]) => value !== void 0).map(([key, value]) => {
    if (is(value, SQL) || is(value, Column)) {
      return [key, value];
    } else {
      return [key, new Param(value, table[Table.Symbol.Columns][key])];
    }
  });
  if (entries.length === 0) {
    throw new Error("No values to set");
  }
  return Object.fromEntries(entries);
}
function applyMixins(baseClass, extendedClasses) {
  for (const extendedClass of extendedClasses) {
    for (const name of Object.getOwnPropertyNames(extendedClass.prototype)) {
      if (name === "constructor") continue;
      Object.defineProperty(
        baseClass.prototype,
        name,
        Object.getOwnPropertyDescriptor(extendedClass.prototype, name) || /* @__PURE__ */ Object.create(null)
      );
    }
  }
}
function getTableColumns(table) {
  return table[Table.Symbol.Columns];
}
function getTableLikeName(table) {
  return is(table, Subquery) ? table._.alias : is(table, View) ? table[ViewBaseConfig].name : is(table, SQL) ? void 0 : table[Table.Symbol.IsAlias] ? table[Table.Symbol.Name] : table[Table.Symbol.BaseName];
}
function getColumnNameAndConfig(a, b) {
  return {
    name: typeof a === "string" && a.length > 0 ? a : "",
    config: typeof a === "object" ? a : b
  };
}
function isConfig(data) {
  if (typeof data !== "object" || data === null) return false;
  if (data.constructor.name !== "Object") return false;
  if ("logger" in data) {
    const type = typeof data["logger"];
    if (type !== "boolean" && (type !== "object" || typeof data["logger"]["logQuery"] !== "function") && type !== "undefined") return false;
    return true;
  }
  if ("schema" in data) {
    const type = typeof data["schema"];
    if (type !== "object" && type !== "undefined") return false;
    return true;
  }
  if ("casing" in data) {
    const type = typeof data["casing"];
    if (type !== "string" && type !== "undefined") return false;
    return true;
  }
  if ("mode" in data) {
    if (data["mode"] !== "default" || data["mode"] !== "planetscale" || data["mode"] !== void 0) return false;
    return true;
  }
  if ("connection" in data) {
    const type = typeof data["connection"];
    if (type !== "string" && type !== "object" && type !== "undefined") return false;
    return true;
  }
  if ("client" in data) {
    const type = typeof data["client"];
    if (type !== "object" && type !== "function" && type !== "undefined") return false;
    return true;
  }
  if (Object.keys(data).length === 0) return true;
  return false;
}
var textDecoder = typeof TextDecoder === "undefined" ? null : new TextDecoder();
var PgIntColumnBaseBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgIntColumnBaseBuilder";
  generatedAlwaysAsIdentity(sequence) {
    if (sequence) {
      const { name, ...options } = sequence;
      this.config.generatedIdentity = {
        type: "always",
        sequenceName: name,
        sequenceOptions: options
      };
    } else {
      this.config.generatedIdentity = {
        type: "always"
      };
    }
    this.config.hasDefault = true;
    this.config.notNull = true;
    return this;
  }
  generatedByDefaultAsIdentity(sequence) {
    if (sequence) {
      const { name, ...options } = sequence;
      this.config.generatedIdentity = {
        type: "byDefault",
        sequenceName: name,
        sequenceOptions: options
      };
    } else {
      this.config.generatedIdentity = {
        type: "byDefault"
      };
    }
    this.config.hasDefault = true;
    this.config.notNull = true;
    return this;
  }
};
var PgBigInt53Builder = class extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgBigInt53Builder";
  constructor(name) {
    super(name, "number", "PgBigInt53");
  }
  /** @internal */
  build(table) {
    return new PgBigInt53(table, this.config);
  }
};
var PgBigInt53 = class extends PgColumn {
  static [entityKind] = "PgBigInt53";
  getSQLType() {
    return "bigint";
  }
  mapFromDriverValue(value) {
    if (typeof value === "number") {
      return value;
    }
    return Number(value);
  }
};
var PgBigInt64Builder = class extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgBigInt64Builder";
  constructor(name) {
    super(name, "bigint", "PgBigInt64");
  }
  /** @internal */
  build(table) {
    return new PgBigInt64(
      table,
      this.config
    );
  }
};
var PgBigInt64 = class extends PgColumn {
  static [entityKind] = "PgBigInt64";
  getSQLType() {
    return "bigint";
  }
  // eslint-disable-next-line unicorn/prefer-native-coercion-functions
  mapFromDriverValue(value) {
    return BigInt(value);
  }
};
function bigint(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config.mode === "number") {
    return new PgBigInt53Builder(name);
  }
  return new PgBigInt64Builder(name);
}
var PgBigSerial53Builder = class extends PgColumnBuilder {
  static [entityKind] = "PgBigSerial53Builder";
  constructor(name) {
    super(name, "number", "PgBigSerial53");
    this.config.hasDefault = true;
    this.config.notNull = true;
  }
  /** @internal */
  build(table) {
    return new PgBigSerial53(
      table,
      this.config
    );
  }
};
var PgBigSerial53 = class extends PgColumn {
  static [entityKind] = "PgBigSerial53";
  getSQLType() {
    return "bigserial";
  }
  mapFromDriverValue(value) {
    if (typeof value === "number") {
      return value;
    }
    return Number(value);
  }
};
var PgBigSerial64Builder = class extends PgColumnBuilder {
  static [entityKind] = "PgBigSerial64Builder";
  constructor(name) {
    super(name, "bigint", "PgBigSerial64");
    this.config.hasDefault = true;
  }
  /** @internal */
  build(table) {
    return new PgBigSerial64(
      table,
      this.config
    );
  }
};
var PgBigSerial64 = class extends PgColumn {
  static [entityKind] = "PgBigSerial64";
  getSQLType() {
    return "bigserial";
  }
  // eslint-disable-next-line unicorn/prefer-native-coercion-functions
  mapFromDriverValue(value) {
    return BigInt(value);
  }
};
function bigserial(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config.mode === "number") {
    return new PgBigSerial53Builder(name);
  }
  return new PgBigSerial64Builder(name);
}
var PgBooleanBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgBooleanBuilder";
  constructor(name) {
    super(name, "boolean", "PgBoolean");
  }
  /** @internal */
  build(table) {
    return new PgBoolean(table, this.config);
  }
};
var PgBoolean = class extends PgColumn {
  static [entityKind] = "PgBoolean";
  getSQLType() {
    return "boolean";
  }
};
function boolean(name) {
  return new PgBooleanBuilder(name ?? "");
}
var PgCharBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgCharBuilder";
  constructor(name, config) {
    super(name, "string", "PgChar");
    this.config.length = config.length;
    this.config.enumValues = config.enum;
  }
  /** @internal */
  build(table) {
    return new PgChar(
      table,
      this.config
    );
  }
};
var PgChar = class extends PgColumn {
  static [entityKind] = "PgChar";
  length = this.config.length;
  enumValues = this.config.enumValues;
  getSQLType() {
    return this.length === void 0 ? `char` : `char(${this.length})`;
  }
};
function char(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgCharBuilder(name, config);
}
var PgCidrBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgCidrBuilder";
  constructor(name) {
    super(name, "string", "PgCidr");
  }
  /** @internal */
  build(table) {
    return new PgCidr(table, this.config);
  }
};
var PgCidr = class extends PgColumn {
  static [entityKind] = "PgCidr";
  getSQLType() {
    return "cidr";
  }
};
function cidr(name) {
  return new PgCidrBuilder(name ?? "");
}
var PgCustomColumnBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgCustomColumnBuilder";
  constructor(name, fieldConfig, customTypeParams) {
    super(name, "custom", "PgCustomColumn");
    this.config.fieldConfig = fieldConfig;
    this.config.customTypeParams = customTypeParams;
  }
  /** @internal */
  build(table) {
    return new PgCustomColumn(
      table,
      this.config
    );
  }
};
var PgCustomColumn = class extends PgColumn {
  static [entityKind] = "PgCustomColumn";
  sqlName;
  mapTo;
  mapFrom;
  constructor(table, config) {
    super(table, config);
    this.sqlName = config.customTypeParams.dataType(config.fieldConfig);
    this.mapTo = config.customTypeParams.toDriver;
    this.mapFrom = config.customTypeParams.fromDriver;
  }
  getSQLType() {
    return this.sqlName;
  }
  mapFromDriverValue(value) {
    return typeof this.mapFrom === "function" ? this.mapFrom(value) : value;
  }
  mapToDriverValue(value) {
    return typeof this.mapTo === "function" ? this.mapTo(value) : value;
  }
};
function customType(customTypeParams) {
  return (a, b) => {
    const { name, config } = getColumnNameAndConfig(a, b);
    return new PgCustomColumnBuilder(name, config, customTypeParams);
  };
}
var PgDateColumnBaseBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgDateColumnBaseBuilder";
  defaultNow() {
    return this.default(sql`now()`);
  }
};
var PgDateBuilder = class extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgDateBuilder";
  constructor(name) {
    super(name, "date", "PgDate");
  }
  /** @internal */
  build(table) {
    return new PgDate(table, this.config);
  }
};
var PgDate = class extends PgColumn {
  static [entityKind] = "PgDate";
  getSQLType() {
    return "date";
  }
  mapFromDriverValue(value) {
    return new Date(value);
  }
  mapToDriverValue(value) {
    return value.toISOString();
  }
};
var PgDateStringBuilder = class extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgDateStringBuilder";
  constructor(name) {
    super(name, "string", "PgDateString");
  }
  /** @internal */
  build(table) {
    return new PgDateString(
      table,
      this.config
    );
  }
};
var PgDateString = class extends PgColumn {
  static [entityKind] = "PgDateString";
  getSQLType() {
    return "date";
  }
};
function date(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config?.mode === "date") {
    return new PgDateBuilder(name);
  }
  return new PgDateStringBuilder(name);
}
var PgDoublePrecisionBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgDoublePrecisionBuilder";
  constructor(name) {
    super(name, "number", "PgDoublePrecision");
  }
  /** @internal */
  build(table) {
    return new PgDoublePrecision(
      table,
      this.config
    );
  }
};
var PgDoublePrecision = class extends PgColumn {
  static [entityKind] = "PgDoublePrecision";
  getSQLType() {
    return "double precision";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      return Number.parseFloat(value);
    }
    return value;
  }
};
function doublePrecision(name) {
  return new PgDoublePrecisionBuilder(name ?? "");
}
var PgInetBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgInetBuilder";
  constructor(name) {
    super(name, "string", "PgInet");
  }
  /** @internal */
  build(table) {
    return new PgInet(table, this.config);
  }
};
var PgInet = class extends PgColumn {
  static [entityKind] = "PgInet";
  getSQLType() {
    return "inet";
  }
};
function inet(name) {
  return new PgInetBuilder(name ?? "");
}
var PgIntegerBuilder = class extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgIntegerBuilder";
  constructor(name) {
    super(name, "number", "PgInteger");
  }
  /** @internal */
  build(table) {
    return new PgInteger(table, this.config);
  }
};
var PgInteger = class extends PgColumn {
  static [entityKind] = "PgInteger";
  getSQLType() {
    return "integer";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      return Number.parseInt(value);
    }
    return value;
  }
};
function integer(name) {
  return new PgIntegerBuilder(name ?? "");
}
var PgIntervalBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgIntervalBuilder";
  constructor(name, intervalConfig) {
    super(name, "string", "PgInterval");
    this.config.intervalConfig = intervalConfig;
  }
  /** @internal */
  build(table) {
    return new PgInterval(table, this.config);
  }
};
var PgInterval = class extends PgColumn {
  static [entityKind] = "PgInterval";
  fields = this.config.intervalConfig.fields;
  precision = this.config.intervalConfig.precision;
  getSQLType() {
    const fields = this.fields ? ` ${this.fields}` : "";
    const precision = this.precision ? `(${this.precision})` : "";
    return `interval${fields}${precision}`;
  }
};
function interval(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgIntervalBuilder(name, config);
}
var PgJsonBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgJsonBuilder";
  constructor(name) {
    super(name, "json", "PgJson");
  }
  /** @internal */
  build(table) {
    return new PgJson(table, this.config);
  }
};
var PgJson = class extends PgColumn {
  static [entityKind] = "PgJson";
  constructor(table, config) {
    super(table, config);
  }
  getSQLType() {
    return "json";
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  }
};
function json(name) {
  return new PgJsonBuilder(name ?? "");
}
var PgJsonbBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgJsonbBuilder";
  constructor(name) {
    super(name, "json", "PgJsonb");
  }
  /** @internal */
  build(table) {
    return new PgJsonb(table, this.config);
  }
};
var PgJsonb = class extends PgColumn {
  static [entityKind] = "PgJsonb";
  constructor(table, config) {
    super(table, config);
  }
  getSQLType() {
    return "jsonb";
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  }
};
function jsonb(name) {
  return new PgJsonbBuilder(name ?? "");
}
var PgLineBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgLineBuilder";
  constructor(name) {
    super(name, "array", "PgLine");
  }
  /** @internal */
  build(table) {
    return new PgLineTuple(
      table,
      this.config
    );
  }
};
var PgLineTuple = class extends PgColumn {
  static [entityKind] = "PgLine";
  getSQLType() {
    return "line";
  }
  mapFromDriverValue(value) {
    const [a, b, c] = value.slice(1, -1).split(",");
    return [Number.parseFloat(a), Number.parseFloat(b), Number.parseFloat(c)];
  }
  mapToDriverValue(value) {
    return `{${value[0]},${value[1]},${value[2]}}`;
  }
};
var PgLineABCBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgLineABCBuilder";
  constructor(name) {
    super(name, "json", "PgLineABC");
  }
  /** @internal */
  build(table) {
    return new PgLineABC(
      table,
      this.config
    );
  }
};
var PgLineABC = class extends PgColumn {
  static [entityKind] = "PgLineABC";
  getSQLType() {
    return "line";
  }
  mapFromDriverValue(value) {
    const [a, b, c] = value.slice(1, -1).split(",");
    return { a: Number.parseFloat(a), b: Number.parseFloat(b), c: Number.parseFloat(c) };
  }
  mapToDriverValue(value) {
    return `{${value.a},${value.b},${value.c}}`;
  }
};
function line(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (!config?.mode || config.mode === "tuple") {
    return new PgLineBuilder(name);
  }
  return new PgLineABCBuilder(name);
}
var PgMacaddrBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgMacaddrBuilder";
  constructor(name) {
    super(name, "string", "PgMacaddr");
  }
  /** @internal */
  build(table) {
    return new PgMacaddr(table, this.config);
  }
};
var PgMacaddr = class extends PgColumn {
  static [entityKind] = "PgMacaddr";
  getSQLType() {
    return "macaddr";
  }
};
function macaddr(name) {
  return new PgMacaddrBuilder(name ?? "");
}
var PgMacaddr8Builder = class extends PgColumnBuilder {
  static [entityKind] = "PgMacaddr8Builder";
  constructor(name) {
    super(name, "string", "PgMacaddr8");
  }
  /** @internal */
  build(table) {
    return new PgMacaddr8(table, this.config);
  }
};
var PgMacaddr8 = class extends PgColumn {
  static [entityKind] = "PgMacaddr8";
  getSQLType() {
    return "macaddr8";
  }
};
function macaddr8(name) {
  return new PgMacaddr8Builder(name ?? "");
}
var PgNumericBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgNumericBuilder";
  constructor(name, precision, scale) {
    super(name, "string", "PgNumeric");
    this.config.precision = precision;
    this.config.scale = scale;
  }
  /** @internal */
  build(table) {
    return new PgNumeric(table, this.config);
  }
};
var PgNumeric = class extends PgColumn {
  static [entityKind] = "PgNumeric";
  precision;
  scale;
  constructor(table, config) {
    super(table, config);
    this.precision = config.precision;
    this.scale = config.scale;
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") return value;
    return String(value);
  }
  getSQLType() {
    if (this.precision !== void 0 && this.scale !== void 0) {
      return `numeric(${this.precision}, ${this.scale})`;
    } else if (this.precision === void 0) {
      return "numeric";
    } else {
      return `numeric(${this.precision})`;
    }
  }
};
var PgNumericNumberBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgNumericNumberBuilder";
  constructor(name, precision, scale) {
    super(name, "number", "PgNumericNumber");
    this.config.precision = precision;
    this.config.scale = scale;
  }
  /** @internal */
  build(table) {
    return new PgNumericNumber(
      table,
      this.config
    );
  }
};
var PgNumericNumber = class extends PgColumn {
  static [entityKind] = "PgNumericNumber";
  precision;
  scale;
  constructor(table, config) {
    super(table, config);
    this.precision = config.precision;
    this.scale = config.scale;
  }
  mapFromDriverValue(value) {
    if (typeof value === "number") return value;
    return Number(value);
  }
  mapToDriverValue = String;
  getSQLType() {
    if (this.precision !== void 0 && this.scale !== void 0) {
      return `numeric(${this.precision}, ${this.scale})`;
    } else if (this.precision === void 0) {
      return "numeric";
    } else {
      return `numeric(${this.precision})`;
    }
  }
};
var PgNumericBigIntBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgNumericBigIntBuilder";
  constructor(name, precision, scale) {
    super(name, "bigint", "PgNumericBigInt");
    this.config.precision = precision;
    this.config.scale = scale;
  }
  /** @internal */
  build(table) {
    return new PgNumericBigInt(
      table,
      this.config
    );
  }
};
var PgNumericBigInt = class extends PgColumn {
  static [entityKind] = "PgNumericBigInt";
  precision;
  scale;
  constructor(table, config) {
    super(table, config);
    this.precision = config.precision;
    this.scale = config.scale;
  }
  mapFromDriverValue = BigInt;
  mapToDriverValue = String;
  getSQLType() {
    if (this.precision !== void 0 && this.scale !== void 0) {
      return `numeric(${this.precision}, ${this.scale})`;
    } else if (this.precision === void 0) {
      return "numeric";
    } else {
      return `numeric(${this.precision})`;
    }
  }
};
function numeric(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  const mode = config?.mode;
  return mode === "number" ? new PgNumericNumberBuilder(name, config?.precision, config?.scale) : mode === "bigint" ? new PgNumericBigIntBuilder(name, config?.precision, config?.scale) : new PgNumericBuilder(name, config?.precision, config?.scale);
}
var PgPointTupleBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgPointTupleBuilder";
  constructor(name) {
    super(name, "array", "PgPointTuple");
  }
  /** @internal */
  build(table) {
    return new PgPointTuple(
      table,
      this.config
    );
  }
};
var PgPointTuple = class extends PgColumn {
  static [entityKind] = "PgPointTuple";
  getSQLType() {
    return "point";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      const [x, y] = value.slice(1, -1).split(",");
      return [Number.parseFloat(x), Number.parseFloat(y)];
    }
    return [value.x, value.y];
  }
  mapToDriverValue(value) {
    return `(${value[0]},${value[1]})`;
  }
};
var PgPointObjectBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgPointObjectBuilder";
  constructor(name) {
    super(name, "json", "PgPointObject");
  }
  /** @internal */
  build(table) {
    return new PgPointObject(
      table,
      this.config
    );
  }
};
var PgPointObject = class extends PgColumn {
  static [entityKind] = "PgPointObject";
  getSQLType() {
    return "point";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      const [x, y] = value.slice(1, -1).split(",");
      return { x: Number.parseFloat(x), y: Number.parseFloat(y) };
    }
    return value;
  }
  mapToDriverValue(value) {
    return `(${value.x},${value.y})`;
  }
};
function point(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (!config?.mode || config.mode === "tuple") {
    return new PgPointTupleBuilder(name);
  }
  return new PgPointObjectBuilder(name);
}
function hexToBytes(hex) {
  const bytes = [];
  for (let c = 0; c < hex.length; c += 2) {
    bytes.push(Number.parseInt(hex.slice(c, c + 2), 16));
  }
  return new Uint8Array(bytes);
}
function bytesToFloat64(bytes, offset) {
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  for (let i = 0; i < 8; i++) {
    view.setUint8(i, bytes[offset + i]);
  }
  return view.getFloat64(0, true);
}
function parseEWKB(hex) {
  const bytes = hexToBytes(hex);
  let offset = 0;
  const byteOrder = bytes[offset];
  offset += 1;
  const view = new DataView(bytes.buffer);
  const geomType = view.getUint32(offset, byteOrder === 1);
  offset += 4;
  let _srid;
  if (geomType & 536870912) {
    _srid = view.getUint32(offset, byteOrder === 1);
    offset += 4;
  }
  if ((geomType & 65535) === 1) {
    const x = bytesToFloat64(bytes, offset);
    offset += 8;
    const y = bytesToFloat64(bytes, offset);
    offset += 8;
    return [x, y];
  }
  throw new Error("Unsupported geometry type");
}
var PgGeometryBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgGeometryBuilder";
  constructor(name) {
    super(name, "array", "PgGeometry");
  }
  /** @internal */
  build(table) {
    return new PgGeometry(
      table,
      this.config
    );
  }
};
var PgGeometry = class extends PgColumn {
  static [entityKind] = "PgGeometry";
  getSQLType() {
    return "geometry(point)";
  }
  mapFromDriverValue(value) {
    return parseEWKB(value);
  }
  mapToDriverValue(value) {
    return `point(${value[0]} ${value[1]})`;
  }
};
var PgGeometryObjectBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgGeometryObjectBuilder";
  constructor(name) {
    super(name, "json", "PgGeometryObject");
  }
  /** @internal */
  build(table) {
    return new PgGeometryObject(
      table,
      this.config
    );
  }
};
var PgGeometryObject = class extends PgColumn {
  static [entityKind] = "PgGeometryObject";
  getSQLType() {
    return "geometry(point)";
  }
  mapFromDriverValue(value) {
    const parsed = parseEWKB(value);
    return { x: parsed[0], y: parsed[1] };
  }
  mapToDriverValue(value) {
    return `point(${value.x} ${value.y})`;
  }
};
function geometry(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (!config?.mode || config.mode === "tuple") {
    return new PgGeometryBuilder(name);
  }
  return new PgGeometryObjectBuilder(name);
}
var PgRealBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgRealBuilder";
  constructor(name, length) {
    super(name, "number", "PgReal");
    this.config.length = length;
  }
  /** @internal */
  build(table) {
    return new PgReal(table, this.config);
  }
};
var PgReal = class extends PgColumn {
  static [entityKind] = "PgReal";
  constructor(table, config) {
    super(table, config);
  }
  getSQLType() {
    return "real";
  }
  mapFromDriverValue = (value) => {
    if (typeof value === "string") {
      return Number.parseFloat(value);
    }
    return value;
  };
};
function real(name) {
  return new PgRealBuilder(name ?? "");
}
var PgSerialBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgSerialBuilder";
  constructor(name) {
    super(name, "number", "PgSerial");
    this.config.hasDefault = true;
    this.config.notNull = true;
  }
  /** @internal */
  build(table) {
    return new PgSerial(table, this.config);
  }
};
var PgSerial = class extends PgColumn {
  static [entityKind] = "PgSerial";
  getSQLType() {
    return "serial";
  }
};
function serial(name) {
  return new PgSerialBuilder(name ?? "");
}
var PgSmallIntBuilder = class extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgSmallIntBuilder";
  constructor(name) {
    super(name, "number", "PgSmallInt");
  }
  /** @internal */
  build(table) {
    return new PgSmallInt(table, this.config);
  }
};
var PgSmallInt = class extends PgColumn {
  static [entityKind] = "PgSmallInt";
  getSQLType() {
    return "smallint";
  }
  mapFromDriverValue = (value) => {
    if (typeof value === "string") {
      return Number(value);
    }
    return value;
  };
};
function smallint(name) {
  return new PgSmallIntBuilder(name ?? "");
}
var PgSmallSerialBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgSmallSerialBuilder";
  constructor(name) {
    super(name, "number", "PgSmallSerial");
    this.config.hasDefault = true;
    this.config.notNull = true;
  }
  /** @internal */
  build(table) {
    return new PgSmallSerial(
      table,
      this.config
    );
  }
};
var PgSmallSerial = class extends PgColumn {
  static [entityKind] = "PgSmallSerial";
  getSQLType() {
    return "smallserial";
  }
};
function smallserial(name) {
  return new PgSmallSerialBuilder(name ?? "");
}
var PgTextBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgTextBuilder";
  constructor(name, config) {
    super(name, "string", "PgText");
    this.config.enumValues = config.enum;
  }
  /** @internal */
  build(table) {
    return new PgText(table, this.config);
  }
};
var PgText = class extends PgColumn {
  static [entityKind] = "PgText";
  enumValues = this.config.enumValues;
  getSQLType() {
    return "text";
  }
};
function text(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgTextBuilder(name, config);
}
var PgTimeBuilder = class extends PgDateColumnBaseBuilder {
  constructor(name, withTimezone, precision) {
    super(name, "string", "PgTime");
    this.withTimezone = withTimezone;
    this.precision = precision;
    this.config.withTimezone = withTimezone;
    this.config.precision = precision;
  }
  static [entityKind] = "PgTimeBuilder";
  /** @internal */
  build(table) {
    return new PgTime(table, this.config);
  }
};
var PgTime = class extends PgColumn {
  static [entityKind] = "PgTime";
  withTimezone;
  precision;
  constructor(table, config) {
    super(table, config);
    this.withTimezone = config.withTimezone;
    this.precision = config.precision;
  }
  getSQLType() {
    const precision = this.precision === void 0 ? "" : `(${this.precision})`;
    return `time${precision}${this.withTimezone ? " with time zone" : ""}`;
  }
};
function time(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgTimeBuilder(name, config.withTimezone ?? false, config.precision);
}
var PgTimestampBuilder = class extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgTimestampBuilder";
  constructor(name, withTimezone, precision) {
    super(name, "date", "PgTimestamp");
    this.config.withTimezone = withTimezone;
    this.config.precision = precision;
  }
  /** @internal */
  build(table) {
    return new PgTimestamp(table, this.config);
  }
};
var PgTimestamp = class extends PgColumn {
  static [entityKind] = "PgTimestamp";
  withTimezone;
  precision;
  constructor(table, config) {
    super(table, config);
    this.withTimezone = config.withTimezone;
    this.precision = config.precision;
  }
  getSQLType() {
    const precision = this.precision === void 0 ? "" : ` (${this.precision})`;
    return `timestamp${precision}${this.withTimezone ? " with time zone" : ""}`;
  }
  mapFromDriverValue = (value) => {
    return new Date(this.withTimezone ? value : value + "+0000");
  };
  mapToDriverValue = (value) => {
    return value.toISOString();
  };
};
var PgTimestampStringBuilder = class extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgTimestampStringBuilder";
  constructor(name, withTimezone, precision) {
    super(name, "string", "PgTimestampString");
    this.config.withTimezone = withTimezone;
    this.config.precision = precision;
  }
  /** @internal */
  build(table) {
    return new PgTimestampString(
      table,
      this.config
    );
  }
};
var PgTimestampString = class extends PgColumn {
  static [entityKind] = "PgTimestampString";
  withTimezone;
  precision;
  constructor(table, config) {
    super(table, config);
    this.withTimezone = config.withTimezone;
    this.precision = config.precision;
  }
  getSQLType() {
    const precision = this.precision === void 0 ? "" : `(${this.precision})`;
    return `timestamp${precision}${this.withTimezone ? " with time zone" : ""}`;
  }
};
function timestamp(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config?.mode === "string") {
    return new PgTimestampStringBuilder(name, config.withTimezone ?? false, config.precision);
  }
  return new PgTimestampBuilder(name, config?.withTimezone ?? false, config?.precision);
}
var PgUUIDBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgUUIDBuilder";
  constructor(name) {
    super(name, "string", "PgUUID");
  }
  /**
   * Adds `default gen_random_uuid()` to the column definition.
   */
  defaultRandom() {
    return this.default(sql`gen_random_uuid()`);
  }
  /** @internal */
  build(table) {
    return new PgUUID(table, this.config);
  }
};
var PgUUID = class extends PgColumn {
  static [entityKind] = "PgUUID";
  getSQLType() {
    return "uuid";
  }
};
function uuid(name) {
  return new PgUUIDBuilder(name ?? "");
}
var PgVarcharBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgVarcharBuilder";
  constructor(name, config) {
    super(name, "string", "PgVarchar");
    this.config.length = config.length;
    this.config.enumValues = config.enum;
  }
  /** @internal */
  build(table) {
    return new PgVarchar(
      table,
      this.config
    );
  }
};
var PgVarchar = class extends PgColumn {
  static [entityKind] = "PgVarchar";
  length = this.config.length;
  enumValues = this.config.enumValues;
  getSQLType() {
    return this.length === void 0 ? `varchar` : `varchar(${this.length})`;
  }
};
function varchar(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgVarcharBuilder(name, config);
}
var PgBinaryVectorBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgBinaryVectorBuilder";
  constructor(name, config) {
    super(name, "string", "PgBinaryVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgBinaryVector(
      table,
      this.config
    );
  }
};
var PgBinaryVector = class extends PgColumn {
  static [entityKind] = "PgBinaryVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `bit(${this.dimensions})`;
  }
};
function bit(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgBinaryVectorBuilder(name, config);
}
var PgHalfVectorBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgHalfVectorBuilder";
  constructor(name, config) {
    super(name, "array", "PgHalfVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgHalfVector(
      table,
      this.config
    );
  }
};
var PgHalfVector = class extends PgColumn {
  static [entityKind] = "PgHalfVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `halfvec(${this.dimensions})`;
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    return value.slice(1, -1).split(",").map((v) => Number.parseFloat(v));
  }
};
function halfvec(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgHalfVectorBuilder(name, config);
}
var PgSparseVectorBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgSparseVectorBuilder";
  constructor(name, config) {
    super(name, "string", "PgSparseVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgSparseVector(
      table,
      this.config
    );
  }
};
var PgSparseVector = class extends PgColumn {
  static [entityKind] = "PgSparseVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `sparsevec(${this.dimensions})`;
  }
};
function sparsevec(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgSparseVectorBuilder(name, config);
}
var PgVectorBuilder = class extends PgColumnBuilder {
  static [entityKind] = "PgVectorBuilder";
  constructor(name, config) {
    super(name, "array", "PgVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgVector(
      table,
      this.config
    );
  }
};
var PgVector = class extends PgColumn {
  static [entityKind] = "PgVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `vector(${this.dimensions})`;
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    return value.slice(1, -1).split(",").map((v) => Number.parseFloat(v));
  }
};
function vector(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgVectorBuilder(name, config);
}
var QueryPromise = class {
  static [entityKind] = "QueryPromise";
  [Symbol.toStringTag] = "QueryPromise";
  catch(onRejected) {
    return this.then(void 0, onRejected);
  }
  finally(onFinally) {
    return this.then(
      (value) => {
        onFinally?.();
        return value;
      },
      (reason) => {
        onFinally?.();
        throw reason;
      }
    );
  }
  then(onFulfilled, onRejected) {
    return this.execute().then(onFulfilled, onRejected);
  }
};
var SelectionProxyHandler = class _SelectionProxyHandler {
  static [entityKind] = "SelectionProxyHandler";
  config;
  constructor(config) {
    this.config = { ...config };
  }
  get(subquery, prop) {
    if (prop === "_") {
      return {
        ...subquery["_"],
        selectedFields: new Proxy(
          subquery._.selectedFields,
          this
        )
      };
    }
    if (prop === ViewBaseConfig) {
      return {
        ...subquery[ViewBaseConfig],
        selectedFields: new Proxy(
          subquery[ViewBaseConfig].selectedFields,
          this
        )
      };
    }
    if (typeof prop === "symbol") {
      return subquery[prop];
    }
    const columns = is(subquery, Subquery) ? subquery._.selectedFields : is(subquery, View) ? subquery[ViewBaseConfig].selectedFields : subquery;
    const value = columns[prop];
    if (is(value, SQL.Aliased)) {
      if (this.config.sqlAliasedBehavior === "sql" && !value.isSelectionField) {
        return value.sql;
      }
      const newValue = value.clone();
      newValue.isSelectionField = true;
      return newValue;
    }
    if (is(value, SQL)) {
      if (this.config.sqlBehavior === "sql") {
        return value;
      }
      throw new Error(
        `You tried to reference "${prop}" field from a subquery, which is a raw SQL field, but it doesn't have an alias declared. Please add an alias to the field using ".as('alias')" method.`
      );
    }
    if (is(value, Column)) {
      if (this.config.alias) {
        return new Proxy(
          value,
          new ColumnAliasProxyHandler(
            new Proxy(
              value.table,
              new TableAliasProxyHandler(this.config.alias, this.config.replaceOriginalName ?? false)
            )
          )
        );
      }
      return value;
    }
    if (typeof value !== "object" || value === null) {
      return value;
    }
    return new Proxy(value, new _SelectionProxyHandler(this.config));
  }
};
function getPgColumnBuilders() {
  return {
    bigint,
    bigserial,
    boolean,
    char,
    cidr,
    customType,
    date,
    doublePrecision,
    inet,
    integer,
    interval,
    json,
    jsonb,
    line,
    macaddr,
    macaddr8,
    numeric,
    point,
    geometry,
    real,
    serial,
    smallint,
    smallserial,
    text,
    time,
    timestamp,
    uuid,
    varchar,
    bit,
    halfvec,
    sparsevec,
    vector
  };
}
var InlineForeignKeys = Symbol.for("drizzle:PgInlineForeignKeys");
var EnableRLS = Symbol.for("drizzle:EnableRLS");
var PgTable = class extends Table {
  static [entityKind] = "PgTable";
  /** @internal */
  static Symbol = Object.assign({}, Table.Symbol, {
    InlineForeignKeys,
    EnableRLS
  });
  /**@internal */
  [InlineForeignKeys] = [];
  /** @internal */
  [EnableRLS] = false;
  /** @internal */
  [Table.Symbol.ExtraConfigBuilder] = void 0;
  /** @internal */
  [Table.Symbol.ExtraConfigColumns] = {};
};
function pgTableWithSchema(name, columns, extraConfig, schema, baseName = name) {
  const rawTable = new PgTable(name, schema, baseName);
  const parsedColumns = typeof columns === "function" ? columns(getPgColumnBuilders()) : columns;
  const builtColumns = Object.fromEntries(
    Object.entries(parsedColumns).map(([name2, colBuilderBase]) => {
      const colBuilder = colBuilderBase;
      colBuilder.setName(name2);
      const column = colBuilder.build(rawTable);
      rawTable[InlineForeignKeys].push(...colBuilder.buildForeignKeys(column, rawTable));
      return [name2, column];
    })
  );
  const builtColumnsForExtraConfig = Object.fromEntries(
    Object.entries(parsedColumns).map(([name2, colBuilderBase]) => {
      const colBuilder = colBuilderBase;
      colBuilder.setName(name2);
      const column = colBuilder.buildExtraConfigColumn(rawTable);
      return [name2, column];
    })
  );
  const table = Object.assign(rawTable, builtColumns);
  table[Table.Symbol.Columns] = builtColumns;
  table[Table.Symbol.ExtraConfigColumns] = builtColumnsForExtraConfig;
  if (extraConfig) {
    table[PgTable.Symbol.ExtraConfigBuilder] = extraConfig;
  }
  return Object.assign(table, {
    enableRLS: () => {
      table[PgTable.Symbol.EnableRLS] = true;
      return table;
    }
  });
}
var pgTable = (name, columns, extraConfig) => {
  return pgTableWithSchema(name, columns, extraConfig, void 0);
};
var IndexBuilderOn = class {
  constructor(unique, name) {
    this.unique = unique;
    this.name = name;
  }
  static [entityKind] = "PgIndexBuilderOn";
  on(...columns) {
    return new IndexBuilder(
      columns.map((it) => {
        if (is(it, SQL)) {
          return it;
        }
        it = it;
        const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
        it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
        return clonedIndexedColumn;
      }),
      this.unique,
      false,
      this.name
    );
  }
  onOnly(...columns) {
    return new IndexBuilder(
      columns.map((it) => {
        if (is(it, SQL)) {
          return it;
        }
        it = it;
        const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
        it.indexConfig = it.defaultConfig;
        return clonedIndexedColumn;
      }),
      this.unique,
      true,
      this.name
    );
  }
  /**
   * Specify what index method to use. Choices are `btree`, `hash`, `gist`, `spgist`, `gin`, `brin`, or user-installed access methods like `bloom`. The default method is `btree.
   *
   * If you have the `pg_vector` extension installed in your database, you can use the `hnsw` and `ivfflat` options, which are predefined types.
   *
   * **You can always specify any string you want in the method, in case Drizzle doesn't have it natively in its types**
   *
   * @param method The name of the index method to be used
   * @param columns
   * @returns
   */
  using(method, ...columns) {
    return new IndexBuilder(
      columns.map((it) => {
        if (is(it, SQL)) {
          return it;
        }
        it = it;
        const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
        it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
        return clonedIndexedColumn;
      }),
      this.unique,
      true,
      this.name,
      method
    );
  }
};
var IndexBuilder = class {
  static [entityKind] = "PgIndexBuilder";
  /** @internal */
  config;
  constructor(columns, unique, only, name, method = "btree") {
    this.config = {
      name,
      columns,
      unique,
      only,
      method
    };
  }
  concurrently() {
    this.config.concurrently = true;
    return this;
  }
  with(obj) {
    this.config.with = obj;
    return this;
  }
  where(condition) {
    this.config.where = condition;
    return this;
  }
  /** @internal */
  build(table) {
    return new Index(this.config, table);
  }
};
var Index = class {
  static [entityKind] = "PgIndex";
  config;
  constructor(config, table) {
    this.config = { ...config, table };
  }
};
function index(name) {
  return new IndexBuilderOn(false, name);
}
function uniqueIndex(name) {
  return new IndexBuilderOn(true, name);
}
function primaryKey(...config) {
  if (config[0].columns) {
    return new PrimaryKeyBuilder(config[0].columns, config[0].name);
  }
  return new PrimaryKeyBuilder(config);
}
var PrimaryKeyBuilder = class {
  static [entityKind] = "PgPrimaryKeyBuilder";
  /** @internal */
  columns;
  /** @internal */
  name;
  constructor(columns, name) {
    this.columns = columns;
    this.name = name;
  }
  /** @internal */
  build(table) {
    return new PrimaryKey(table, this.columns, this.name);
  }
};
var PrimaryKey = class {
  constructor(table, columns, name) {
    this.table = table;
    this.columns = columns;
    this.name = name;
  }
  static [entityKind] = "PgPrimaryKey";
  columns;
  name;
  getName() {
    return this.name ?? `${this.table[PgTable.Symbol.Name]}_${this.columns.map((column) => column.name).join("_")}_pk`;
  }
};
function toSnakeCase(input) {
  const words = input.replace(/['\u2019]/g, "").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g) ?? [];
  return words.map((word) => word.toLowerCase()).join("_");
}
function toCamelCase(input) {
  const words = input.replace(/['\u2019]/g, "").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g) ?? [];
  return words.reduce((acc, word, i) => {
    const formattedWord = i === 0 ? word.toLowerCase() : `${word[0].toUpperCase()}${word.slice(1)}`;
    return acc + formattedWord;
  }, "");
}
function noopCase(input) {
  return input;
}
var CasingCache = class {
  static [entityKind] = "CasingCache";
  /** @internal */
  cache = {};
  cachedTables = {};
  convert;
  constructor(casing) {
    this.convert = casing === "snake_case" ? toSnakeCase : casing === "camelCase" ? toCamelCase : noopCase;
  }
  getColumnCasing(column) {
    if (!column.keyAsName) return column.name;
    const schema = column.table[Table.Symbol.Schema] ?? "public";
    const tableName = column.table[Table.Symbol.OriginalName];
    const key = `${schema}.${tableName}.${column.name}`;
    if (!this.cache[key]) {
      this.cacheTable(column.table);
    }
    return this.cache[key];
  }
  cacheTable(table) {
    const schema = table[Table.Symbol.Schema] ?? "public";
    const tableName = table[Table.Symbol.OriginalName];
    const tableKey = `${schema}.${tableName}`;
    if (!this.cachedTables[tableKey]) {
      for (const column of Object.values(table[Table.Symbol.Columns])) {
        const columnKey = `${tableKey}.${column.name}`;
        this.cache[columnKey] = this.convert(column.name);
      }
      this.cachedTables[tableKey] = true;
    }
  }
  clearCache() {
    this.cache = {};
    this.cachedTables = {};
  }
};
var DrizzleError = class extends Error {
  static [entityKind] = "DrizzleError";
  constructor({ message, cause }) {
    super(message);
    this.name = "DrizzleError";
    this.cause = cause;
  }
};
var DrizzleQueryError = class _DrizzleQueryError extends Error {
  constructor(query, params, cause) {
    super(`Failed query: ${query}
params: ${params}`);
    this.query = query;
    this.params = params;
    this.cause = cause;
    Error.captureStackTrace(this, _DrizzleQueryError);
    if (cause) this.cause = cause;
  }
};
var TransactionRollbackError = class extends DrizzleError {
  static [entityKind] = "TransactionRollbackError";
  constructor() {
    super({ message: "Rollback" });
  }
};
function bindIfParam(value, column) {
  if (isDriverValueEncoder(column) && !isSQLWrapper(value) && !is(value, Param) && !is(value, Placeholder) && !is(value, Column) && !is(value, Table) && !is(value, View)) {
    return new Param(value, column);
  }
  return value;
}
var eq = (left, right) => {
  return sql`${left} = ${bindIfParam(right, left)}`;
};
var ne = (left, right) => {
  return sql`${left} <> ${bindIfParam(right, left)}`;
};
function and(...unfilteredConditions) {
  const conditions = unfilteredConditions.filter(
    (c) => c !== void 0
  );
  if (conditions.length === 0) {
    return void 0;
  }
  if (conditions.length === 1) {
    return new SQL(conditions);
  }
  return new SQL([
    new StringChunk("("),
    sql.join(conditions, new StringChunk(" and ")),
    new StringChunk(")")
  ]);
}
function or(...unfilteredConditions) {
  const conditions = unfilteredConditions.filter(
    (c) => c !== void 0
  );
  if (conditions.length === 0) {
    return void 0;
  }
  if (conditions.length === 1) {
    return new SQL(conditions);
  }
  return new SQL([
    new StringChunk("("),
    sql.join(conditions, new StringChunk(" or ")),
    new StringChunk(")")
  ]);
}
function not(condition) {
  return sql`not ${condition}`;
}
var gt = (left, right) => {
  return sql`${left} > ${bindIfParam(right, left)}`;
};
var gte = (left, right) => {
  return sql`${left} >= ${bindIfParam(right, left)}`;
};
var lt = (left, right) => {
  return sql`${left} < ${bindIfParam(right, left)}`;
};
var lte = (left, right) => {
  return sql`${left} <= ${bindIfParam(right, left)}`;
};
function inArray(column, values) {
  if (Array.isArray(values)) {
    if (values.length === 0) {
      return sql`false`;
    }
    return sql`${column} in ${values.map((v) => bindIfParam(v, column))}`;
  }
  return sql`${column} in ${bindIfParam(values, column)}`;
}
function notInArray(column, values) {
  if (Array.isArray(values)) {
    if (values.length === 0) {
      return sql`true`;
    }
    return sql`${column} not in ${values.map((v) => bindIfParam(v, column))}`;
  }
  return sql`${column} not in ${bindIfParam(values, column)}`;
}
function isNull(value) {
  return sql`${value} is null`;
}
function isNotNull(value) {
  return sql`${value} is not null`;
}
function exists(subquery) {
  return sql`exists ${subquery}`;
}
function notExists(subquery) {
  return sql`not exists ${subquery}`;
}
function between(column, min, max) {
  return sql`${column} between ${bindIfParam(min, column)} and ${bindIfParam(
    max,
    column
  )}`;
}
function notBetween(column, min, max) {
  return sql`${column} not between ${bindIfParam(
    min,
    column
  )} and ${bindIfParam(max, column)}`;
}
function like(column, value) {
  return sql`${column} like ${value}`;
}
function notLike(column, value) {
  return sql`${column} not like ${value}`;
}
function ilike(column, value) {
  return sql`${column} ilike ${value}`;
}
function notIlike(column, value) {
  return sql`${column} not ilike ${value}`;
}
function asc(column) {
  return sql`${column} asc`;
}
function desc(column) {
  return sql`${column} desc`;
}
var Relation = class {
  constructor(sourceTable, referencedTable, relationName) {
    this.sourceTable = sourceTable;
    this.referencedTable = referencedTable;
    this.relationName = relationName;
    this.referencedTableName = referencedTable[Table.Symbol.Name];
  }
  static [entityKind] = "Relation";
  referencedTableName;
  fieldName;
};
var Relations = class {
  constructor(table, config) {
    this.table = table;
    this.config = config;
  }
  static [entityKind] = "Relations";
};
var One = class _One extends Relation {
  constructor(sourceTable, referencedTable, config, isNullable) {
    super(sourceTable, referencedTable, config?.relationName);
    this.config = config;
    this.isNullable = isNullable;
  }
  static [entityKind] = "One";
  withFieldName(fieldName) {
    const relation = new _One(
      this.sourceTable,
      this.referencedTable,
      this.config,
      this.isNullable
    );
    relation.fieldName = fieldName;
    return relation;
  }
};
var Many = class _Many extends Relation {
  constructor(sourceTable, referencedTable, config) {
    super(sourceTable, referencedTable, config?.relationName);
    this.config = config;
  }
  static [entityKind] = "Many";
  withFieldName(fieldName) {
    const relation = new _Many(
      this.sourceTable,
      this.referencedTable,
      this.config
    );
    relation.fieldName = fieldName;
    return relation;
  }
};
function getOperators() {
  return {
    and,
    between,
    eq,
    exists,
    gt,
    gte,
    ilike,
    inArray,
    isNull,
    isNotNull,
    like,
    lt,
    lte,
    ne,
    not,
    notBetween,
    notExists,
    notLike,
    notIlike,
    notInArray,
    or,
    sql
  };
}
function getOrderByOperators() {
  return {
    sql,
    asc,
    desc
  };
}
function extractTablesRelationalConfig(schema, configHelpers) {
  if (Object.keys(schema).length === 1 && "default" in schema && !is(schema["default"], Table)) {
    schema = schema["default"];
  }
  const tableNamesMap = {};
  const relationsBuffer = {};
  const tablesConfig = {};
  for (const [key, value] of Object.entries(schema)) {
    if (is(value, Table)) {
      const dbName = getTableUniqueName(value);
      const bufferedRelations = relationsBuffer[dbName];
      tableNamesMap[dbName] = key;
      tablesConfig[key] = {
        tsName: key,
        dbName: value[Table.Symbol.Name],
        schema: value[Table.Symbol.Schema],
        columns: value[Table.Symbol.Columns],
        relations: bufferedRelations?.relations ?? {},
        primaryKey: bufferedRelations?.primaryKey ?? []
      };
      for (const column of Object.values(
        value[Table.Symbol.Columns]
      )) {
        if (column.primary) {
          tablesConfig[key].primaryKey.push(column);
        }
      }
      const extraConfig = value[Table.Symbol.ExtraConfigBuilder]?.(value[Table.Symbol.ExtraConfigColumns]);
      if (extraConfig) {
        for (const configEntry of Object.values(extraConfig)) {
          if (is(configEntry, PrimaryKeyBuilder)) {
            tablesConfig[key].primaryKey.push(...configEntry.columns);
          }
        }
      }
    } else if (is(value, Relations)) {
      const dbName = getTableUniqueName(value.table);
      const tableName = tableNamesMap[dbName];
      const relations2 = value.config(
        configHelpers(value.table)
      );
      let primaryKey2;
      for (const [relationName, relation] of Object.entries(relations2)) {
        if (tableName) {
          const tableConfig = tablesConfig[tableName];
          tableConfig.relations[relationName] = relation;
          if (primaryKey2) {
            tableConfig.primaryKey.push(...primaryKey2);
          }
        } else {
          if (!(dbName in relationsBuffer)) {
            relationsBuffer[dbName] = {
              relations: {},
              primaryKey: primaryKey2
            };
          }
          relationsBuffer[dbName].relations[relationName] = relation;
        }
      }
    }
  }
  return { tables: tablesConfig, tableNamesMap };
}
function createOne(sourceTable) {
  return function one(table, config) {
    return new One(
      sourceTable,
      table,
      config,
      config?.fields.reduce((res, f) => res && f.notNull, true) ?? false
    );
  };
}
function createMany(sourceTable) {
  return function many(referencedTable, config) {
    return new Many(sourceTable, referencedTable, config);
  };
}
function normalizeRelation(schema, tableNamesMap, relation) {
  if (is(relation, One) && relation.config) {
    return {
      fields: relation.config.fields,
      references: relation.config.references
    };
  }
  const referencedTableTsName = tableNamesMap[getTableUniqueName(relation.referencedTable)];
  if (!referencedTableTsName) {
    throw new Error(
      `Table "${relation.referencedTable[Table.Symbol.Name]}" not found in schema`
    );
  }
  const referencedTableConfig = schema[referencedTableTsName];
  if (!referencedTableConfig) {
    throw new Error(`Table "${referencedTableTsName}" not found in schema`);
  }
  const sourceTable = relation.sourceTable;
  const sourceTableTsName = tableNamesMap[getTableUniqueName(sourceTable)];
  if (!sourceTableTsName) {
    throw new Error(
      `Table "${sourceTable[Table.Symbol.Name]}" not found in schema`
    );
  }
  const reverseRelations = [];
  for (const referencedTableRelation of Object.values(
    referencedTableConfig.relations
  )) {
    if (relation.relationName && relation !== referencedTableRelation && referencedTableRelation.relationName === relation.relationName || !relation.relationName && referencedTableRelation.referencedTable === relation.sourceTable) {
      reverseRelations.push(referencedTableRelation);
    }
  }
  if (reverseRelations.length > 1) {
    throw relation.relationName ? new Error(
      `There are multiple relations with name "${relation.relationName}" in table "${referencedTableTsName}"`
    ) : new Error(
      `There are multiple relations between "${referencedTableTsName}" and "${relation.sourceTable[Table.Symbol.Name]}". Please specify relation name`
    );
  }
  if (reverseRelations[0] && is(reverseRelations[0], One) && reverseRelations[0].config) {
    return {
      fields: reverseRelations[0].config.references,
      references: reverseRelations[0].config.fields
    };
  }
  throw new Error(
    `There is not enough information to infer relation "${sourceTableTsName}.${relation.fieldName}"`
  );
}
function createTableRelationsHelpers(sourceTable) {
  return {
    one: createOne(sourceTable),
    many: createMany(sourceTable)
  };
}
function mapRelationalRow(tablesConfig, tableConfig, row, buildQueryResultSelection, mapColumnValue = (value) => value) {
  const result = {};
  for (const [
    selectionItemIndex,
    selectionItem
  ] of buildQueryResultSelection.entries()) {
    if (selectionItem.isJson) {
      const relation = tableConfig.relations[selectionItem.tsKey];
      const rawSubRows = row[selectionItemIndex];
      const subRows = typeof rawSubRows === "string" ? JSON.parse(rawSubRows) : rawSubRows;
      result[selectionItem.tsKey] = is(relation, One) ? subRows && mapRelationalRow(
        tablesConfig,
        tablesConfig[selectionItem.relationTableTsKey],
        subRows,
        selectionItem.selection,
        mapColumnValue
      ) : subRows.map(
        (subRow) => mapRelationalRow(
          tablesConfig,
          tablesConfig[selectionItem.relationTableTsKey],
          subRow,
          selectionItem.selection,
          mapColumnValue
        )
      );
    } else {
      const value = mapColumnValue(row[selectionItemIndex]);
      const field = selectionItem.field;
      let decoder;
      if (is(field, Column)) {
        decoder = field;
      } else if (is(field, SQL)) {
        decoder = field.decoder;
      } else {
        decoder = field.sql.decoder;
      }
      result[selectionItem.tsKey] = value === null ? null : decoder.mapFromDriverValue(value);
    }
  }
  return result;
}
var PgViewBase = class extends View {
  static [entityKind] = "PgViewBase";
};
var PgDialect = class {
  static [entityKind] = "PgDialect";
  /** @internal */
  casing;
  constructor(config) {
    this.casing = new CasingCache(config?.casing);
  }
  async migrate(migrations, session, config) {
    const migrationsTable = typeof config === "string" ? "__drizzle_migrations" : config.migrationsTable ?? "__drizzle_migrations";
    const migrationsSchema = typeof config === "string" ? "drizzle" : config.migrationsSchema ?? "drizzle";
    const migrationTableCreate = sql`
			CREATE TABLE IF NOT EXISTS ${sql.identifier(migrationsSchema)}.${sql.identifier(migrationsTable)} (
				id SERIAL PRIMARY KEY,
				hash text NOT NULL,
				created_at bigint
			)
		`;
    await session.execute(sql`CREATE SCHEMA IF NOT EXISTS ${sql.identifier(migrationsSchema)}`);
    await session.execute(migrationTableCreate);
    const dbMigrations = await session.all(
      sql`select id, hash, created_at from ${sql.identifier(migrationsSchema)}.${sql.identifier(migrationsTable)} order by created_at desc limit 1`
    );
    const lastDbMigration = dbMigrations[0];
    await session.transaction(async (tx) => {
      for await (const migration of migrations) {
        if (!lastDbMigration || Number(lastDbMigration.created_at) < migration.folderMillis) {
          for (const stmt of migration.sql) {
            await tx.execute(sql.raw(stmt));
          }
          await tx.execute(
            sql`insert into ${sql.identifier(migrationsSchema)}.${sql.identifier(migrationsTable)} ("hash", "created_at") values(${migration.hash}, ${migration.folderMillis})`
          );
        }
      }
    });
  }
  escapeName(name) {
    return `"${name}"`;
  }
  escapeParam(num) {
    return `$${num + 1}`;
  }
  escapeString(str) {
    return `'${str.replace(/'/g, "''")}'`;
  }
  buildWithCTE(queries) {
    if (!queries?.length) return void 0;
    const withSqlChunks = [sql`with `];
    for (const [i, w] of queries.entries()) {
      withSqlChunks.push(sql`${sql.identifier(w._.alias)} as (${w._.sql})`);
      if (i < queries.length - 1) {
        withSqlChunks.push(sql`, `);
      }
    }
    withSqlChunks.push(sql` `);
    return sql.join(withSqlChunks);
  }
  buildDeleteQuery({ table, where, returning, withList }) {
    const withSql = this.buildWithCTE(withList);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: true })}` : void 0;
    const whereSql = where ? sql` where ${where}` : void 0;
    return sql`${withSql}delete from ${table}${whereSql}${returningSql}`;
  }
  buildUpdateSet(table, set) {
    const tableColumns = table[Table.Symbol.Columns];
    const columnNames = Object.keys(tableColumns).filter(
      (colName) => set[colName] !== void 0 || tableColumns[colName]?.onUpdateFn !== void 0
    );
    const setSize = columnNames.length;
    return sql.join(columnNames.flatMap((colName, i) => {
      const col = tableColumns[colName];
      const value = set[colName] ?? sql.param(col.onUpdateFn(), col);
      const res = sql`${sql.identifier(this.casing.getColumnCasing(col))} = ${value}`;
      if (i < setSize - 1) {
        return [res, sql.raw(", ")];
      }
      return [res];
    }));
  }
  buildUpdateQuery({ table, set, where, returning, withList, from, joins }) {
    const withSql = this.buildWithCTE(withList);
    const tableName = table[PgTable.Symbol.Name];
    const tableSchema = table[PgTable.Symbol.Schema];
    const origTableName = table[PgTable.Symbol.OriginalName];
    const alias = tableName === origTableName ? void 0 : tableName;
    const tableSql = sql`${tableSchema ? sql`${sql.identifier(tableSchema)}.` : void 0}${sql.identifier(origTableName)}${alias && sql` ${sql.identifier(alias)}`}`;
    const setSql = this.buildUpdateSet(table, set);
    const fromSql = from && sql.join([sql.raw(" from "), this.buildFromTable(from)]);
    const joinsSql = this.buildJoins(joins);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: !from })}` : void 0;
    const whereSql = where ? sql` where ${where}` : void 0;
    return sql`${withSql}update ${tableSql} set ${setSql}${fromSql}${joinsSql}${whereSql}${returningSql}`;
  }
  /**
   * Builds selection SQL with provided fields/expressions
   *
   * Examples:
   *
   * `select <selection> from`
   *
   * `insert ... returning <selection>`
   *
   * If `isSingleTable` is true, then columns won't be prefixed with table name
   */
  buildSelection(fields, { isSingleTable = false } = {}) {
    const columnsLen = fields.length;
    const chunks = fields.flatMap(({ field }, i) => {
      const chunk = [];
      if (is(field, SQL.Aliased) && field.isSelectionField) {
        chunk.push(sql.identifier(field.fieldAlias));
      } else if (is(field, SQL.Aliased) || is(field, SQL)) {
        const query = is(field, SQL.Aliased) ? field.sql : field;
        if (isSingleTable) {
          chunk.push(
            new SQL(
              query.queryChunks.map((c) => {
                if (is(c, PgColumn)) {
                  return sql.identifier(this.casing.getColumnCasing(c));
                }
                return c;
              })
            )
          );
        } else {
          chunk.push(query);
        }
        if (is(field, SQL.Aliased)) {
          chunk.push(sql` as ${sql.identifier(field.fieldAlias)}`);
        }
      } else if (is(field, Column)) {
        if (isSingleTable) {
          chunk.push(sql.identifier(this.casing.getColumnCasing(field)));
        } else {
          chunk.push(field);
        }
      }
      if (i < columnsLen - 1) {
        chunk.push(sql`, `);
      }
      return chunk;
    });
    return sql.join(chunks);
  }
  buildJoins(joins) {
    if (!joins || joins.length === 0) {
      return void 0;
    }
    const joinsArray = [];
    for (const [index2, joinMeta] of joins.entries()) {
      if (index2 === 0) {
        joinsArray.push(sql` `);
      }
      const table = joinMeta.table;
      const lateralSql = joinMeta.lateral ? sql` lateral` : void 0;
      const onSql = joinMeta.on ? sql` on ${joinMeta.on}` : void 0;
      if (is(table, PgTable)) {
        const tableName = table[PgTable.Symbol.Name];
        const tableSchema = table[PgTable.Symbol.Schema];
        const origTableName = table[PgTable.Symbol.OriginalName];
        const alias = tableName === origTableName ? void 0 : joinMeta.alias;
        joinsArray.push(
          sql`${sql.raw(joinMeta.joinType)} join${lateralSql} ${tableSchema ? sql`${sql.identifier(tableSchema)}.` : void 0}${sql.identifier(origTableName)}${alias && sql` ${sql.identifier(alias)}`}${onSql}`
        );
      } else if (is(table, View)) {
        const viewName = table[ViewBaseConfig].name;
        const viewSchema = table[ViewBaseConfig].schema;
        const origViewName = table[ViewBaseConfig].originalName;
        const alias = viewName === origViewName ? void 0 : joinMeta.alias;
        joinsArray.push(
          sql`${sql.raw(joinMeta.joinType)} join${lateralSql} ${viewSchema ? sql`${sql.identifier(viewSchema)}.` : void 0}${sql.identifier(origViewName)}${alias && sql` ${sql.identifier(alias)}`}${onSql}`
        );
      } else {
        joinsArray.push(
          sql`${sql.raw(joinMeta.joinType)} join${lateralSql} ${table}${onSql}`
        );
      }
      if (index2 < joins.length - 1) {
        joinsArray.push(sql` `);
      }
    }
    return sql.join(joinsArray);
  }
  buildFromTable(table) {
    if (is(table, Table) && table[Table.Symbol.IsAlias]) {
      let fullName = sql`${sql.identifier(table[Table.Symbol.OriginalName])}`;
      if (table[Table.Symbol.Schema]) {
        fullName = sql`${sql.identifier(table[Table.Symbol.Schema])}.${fullName}`;
      }
      return sql`${fullName} ${sql.identifier(table[Table.Symbol.Name])}`;
    }
    return table;
  }
  buildSelectQuery({
    withList,
    fields,
    fieldsFlat,
    where,
    having,
    table,
    joins,
    orderBy,
    groupBy,
    limit,
    offset,
    lockingClause,
    distinct,
    setOperators
  }) {
    const fieldsList = fieldsFlat ?? orderSelectedFields(fields);
    for (const f of fieldsList) {
      if (is(f.field, Column) && getTableName(f.field.table) !== (is(table, Subquery) ? table._.alias : is(table, PgViewBase) ? table[ViewBaseConfig].name : is(table, SQL) ? void 0 : getTableName(table)) && !((table2) => joins?.some(
        ({ alias }) => alias === (table2[Table.Symbol.IsAlias] ? getTableName(table2) : table2[Table.Symbol.BaseName])
      ))(f.field.table)) {
        const tableName = getTableName(f.field.table);
        throw new Error(
          `Your "${f.path.join("->")}" field references a column "${tableName}"."${f.field.name}", but the table "${tableName}" is not part of the query! Did you forget to join it?`
        );
      }
    }
    const isSingleTable = !joins || joins.length === 0;
    const withSql = this.buildWithCTE(withList);
    let distinctSql;
    if (distinct) {
      distinctSql = distinct === true ? sql` distinct` : sql` distinct on (${sql.join(distinct.on, sql`, `)})`;
    }
    const selection = this.buildSelection(fieldsList, { isSingleTable });
    const tableSql = this.buildFromTable(table);
    const joinsSql = this.buildJoins(joins);
    const whereSql = where ? sql` where ${where}` : void 0;
    const havingSql = having ? sql` having ${having}` : void 0;
    let orderBySql;
    if (orderBy && orderBy.length > 0) {
      orderBySql = sql` order by ${sql.join(orderBy, sql`, `)}`;
    }
    let groupBySql;
    if (groupBy && groupBy.length > 0) {
      groupBySql = sql` group by ${sql.join(groupBy, sql`, `)}`;
    }
    const limitSql = typeof limit === "object" || typeof limit === "number" && limit >= 0 ? sql` limit ${limit}` : void 0;
    const offsetSql = offset ? sql` offset ${offset}` : void 0;
    const lockingClauseSql = sql.empty();
    if (lockingClause) {
      const clauseSql = sql` for ${sql.raw(lockingClause.strength)}`;
      if (lockingClause.config.of) {
        clauseSql.append(
          sql` of ${sql.join(
            Array.isArray(lockingClause.config.of) ? lockingClause.config.of : [lockingClause.config.of],
            sql`, `
          )}`
        );
      }
      if (lockingClause.config.noWait) {
        clauseSql.append(sql` nowait`);
      } else if (lockingClause.config.skipLocked) {
        clauseSql.append(sql` skip locked`);
      }
      lockingClauseSql.append(clauseSql);
    }
    const finalQuery = sql`${withSql}select${distinctSql} ${selection} from ${tableSql}${joinsSql}${whereSql}${groupBySql}${havingSql}${orderBySql}${limitSql}${offsetSql}${lockingClauseSql}`;
    if (setOperators.length > 0) {
      return this.buildSetOperations(finalQuery, setOperators);
    }
    return finalQuery;
  }
  buildSetOperations(leftSelect, setOperators) {
    const [setOperator, ...rest] = setOperators;
    if (!setOperator) {
      throw new Error("Cannot pass undefined values to any set operator");
    }
    if (rest.length === 0) {
      return this.buildSetOperationQuery({ leftSelect, setOperator });
    }
    return this.buildSetOperations(
      this.buildSetOperationQuery({ leftSelect, setOperator }),
      rest
    );
  }
  buildSetOperationQuery({
    leftSelect,
    setOperator: { type, isAll, rightSelect, limit, orderBy, offset }
  }) {
    const leftChunk = sql`(${leftSelect.getSQL()}) `;
    const rightChunk = sql`(${rightSelect.getSQL()})`;
    let orderBySql;
    if (orderBy && orderBy.length > 0) {
      const orderByValues = [];
      for (const singleOrderBy of orderBy) {
        if (is(singleOrderBy, PgColumn)) {
          orderByValues.push(sql.identifier(singleOrderBy.name));
        } else if (is(singleOrderBy, SQL)) {
          for (let i = 0; i < singleOrderBy.queryChunks.length; i++) {
            const chunk = singleOrderBy.queryChunks[i];
            if (is(chunk, PgColumn)) {
              singleOrderBy.queryChunks[i] = sql.identifier(chunk.name);
            }
          }
          orderByValues.push(sql`${singleOrderBy}`);
        } else {
          orderByValues.push(sql`${singleOrderBy}`);
        }
      }
      orderBySql = sql` order by ${sql.join(orderByValues, sql`, `)} `;
    }
    const limitSql = typeof limit === "object" || typeof limit === "number" && limit >= 0 ? sql` limit ${limit}` : void 0;
    const operatorChunk = sql.raw(`${type} ${isAll ? "all " : ""}`);
    const offsetSql = offset ? sql` offset ${offset}` : void 0;
    return sql`${leftChunk}${operatorChunk}${rightChunk}${orderBySql}${limitSql}${offsetSql}`;
  }
  buildInsertQuery({ table, values: valuesOrSelect, onConflict, returning, withList, select, overridingSystemValue_ }) {
    const valuesSqlList = [];
    const columns = table[Table.Symbol.Columns];
    const colEntries = Object.entries(columns).filter(([_, col]) => !col.shouldDisableInsert());
    const insertOrder = colEntries.map(
      ([, column]) => sql.identifier(this.casing.getColumnCasing(column))
    );
    if (select) {
      const select2 = valuesOrSelect;
      if (is(select2, SQL)) {
        valuesSqlList.push(select2);
      } else {
        valuesSqlList.push(select2.getSQL());
      }
    } else {
      const values = valuesOrSelect;
      valuesSqlList.push(sql.raw("values "));
      for (const [valueIndex, value] of values.entries()) {
        const valueList = [];
        for (const [fieldName, col] of colEntries) {
          const colValue = value[fieldName];
          if (colValue === void 0 || is(colValue, Param) && colValue.value === void 0) {
            if (col.defaultFn !== void 0) {
              const defaultFnResult = col.defaultFn();
              const defaultValue = is(defaultFnResult, SQL) ? defaultFnResult : sql.param(defaultFnResult, col);
              valueList.push(defaultValue);
            } else if (!col.default && col.onUpdateFn !== void 0) {
              const onUpdateFnResult = col.onUpdateFn();
              const newValue = is(onUpdateFnResult, SQL) ? onUpdateFnResult : sql.param(onUpdateFnResult, col);
              valueList.push(newValue);
            } else {
              valueList.push(sql`default`);
            }
          } else {
            valueList.push(colValue);
          }
        }
        valuesSqlList.push(valueList);
        if (valueIndex < values.length - 1) {
          valuesSqlList.push(sql`, `);
        }
      }
    }
    const withSql = this.buildWithCTE(withList);
    const valuesSql = sql.join(valuesSqlList);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: true })}` : void 0;
    const onConflictSql = onConflict ? sql` on conflict ${onConflict}` : void 0;
    const overridingSql = overridingSystemValue_ === true ? sql`overriding system value ` : void 0;
    return sql`${withSql}insert into ${table} ${insertOrder} ${overridingSql}${valuesSql}${onConflictSql}${returningSql}`;
  }
  buildRefreshMaterializedViewQuery({ view, concurrently, withNoData }) {
    const concurrentlySql = concurrently ? sql` concurrently` : void 0;
    const withNoDataSql = withNoData ? sql` with no data` : void 0;
    return sql`refresh materialized view${concurrentlySql} ${view}${withNoDataSql}`;
  }
  prepareTyping(encoder) {
    if (is(encoder, PgJsonb) || is(encoder, PgJson)) {
      return "json";
    } else if (is(encoder, PgNumeric)) {
      return "decimal";
    } else if (is(encoder, PgTime)) {
      return "time";
    } else if (is(encoder, PgTimestamp) || is(encoder, PgTimestampString)) {
      return "timestamp";
    } else if (is(encoder, PgDate) || is(encoder, PgDateString)) {
      return "date";
    } else if (is(encoder, PgUUID)) {
      return "uuid";
    } else {
      return "none";
    }
  }
  sqlToQuery(sql2, invokeSource) {
    return sql2.toQuery({
      casing: this.casing,
      escapeName: this.escapeName,
      escapeParam: this.escapeParam,
      escapeString: this.escapeString,
      prepareTyping: this.prepareTyping,
      invokeSource
    });
  }
  // buildRelationalQueryWithPK({
  // 	fullSchema,
  // 	schema,
  // 	tableNamesMap,
  // 	table,
  // 	tableConfig,
  // 	queryConfig: config,
  // 	tableAlias,
  // 	isRoot = false,
  // 	joinOn,
  // }: {
  // 	fullSchema: Record<string, unknown>;
  // 	schema: TablesRelationalConfig;
  // 	tableNamesMap: Record<string, string>;
  // 	table: PgTable;
  // 	tableConfig: TableRelationalConfig;
  // 	queryConfig: true | DBQueryConfig<'many', true>;
  // 	tableAlias: string;
  // 	isRoot?: boolean;
  // 	joinOn?: SQL;
  // }): BuildRelationalQueryResult<PgTable, PgColumn> {
  // 	// For { "<relation>": true }, return a table with selection of all columns
  // 	if (config === true) {
  // 		const selectionEntries = Object.entries(tableConfig.columns);
  // 		const selection: BuildRelationalQueryResult<PgTable, PgColumn>['selection'] = selectionEntries.map((
  // 			[key, value],
  // 		) => ({
  // 			dbKey: value.name,
  // 			tsKey: key,
  // 			field: value as PgColumn,
  // 			relationTableTsKey: undefined,
  // 			isJson: false,
  // 			selection: [],
  // 		}));
  // 		return {
  // 			tableTsKey: tableConfig.tsName,
  // 			sql: table,
  // 			selection,
  // 		};
  // 	}
  // 	// let selection: BuildRelationalQueryResult<PgTable, PgColumn>['selection'] = [];
  // 	// let selectionForBuild = selection;
  // 	const aliasedColumns = Object.fromEntries(
  // 		Object.entries(tableConfig.columns).map(([key, value]) => [key, aliasedTableColumn(value, tableAlias)]),
  // 	);
  // 	const aliasedRelations = Object.fromEntries(
  // 		Object.entries(tableConfig.relations).map(([key, value]) => [key, aliasedRelation(value, tableAlias)]),
  // 	);
  // 	const aliasedFields = Object.assign({}, aliasedColumns, aliasedRelations);
  // 	let where, hasUserDefinedWhere;
  // 	if (config.where) {
  // 		const whereSql = typeof config.where === 'function' ? config.where(aliasedFields, operators) : config.where;
  // 		where = whereSql && mapColumnsInSQLToAlias(whereSql, tableAlias);
  // 		hasUserDefinedWhere = !!where;
  // 	}
  // 	where = and(joinOn, where);
  // 	// const fieldsSelection: { tsKey: string; value: PgColumn | SQL.Aliased; isExtra?: boolean }[] = [];
  // 	let joins: Join[] = [];
  // 	let selectedColumns: string[] = [];
  // 	// Figure out which columns to select
  // 	if (config.columns) {
  // 		let isIncludeMode = false;
  // 		for (const [field, value] of Object.entries(config.columns)) {
  // 			if (value === undefined) {
  // 				continue;
  // 			}
  // 			if (field in tableConfig.columns) {
  // 				if (!isIncludeMode && value === true) {
  // 					isIncludeMode = true;
  // 				}
  // 				selectedColumns.push(field);
  // 			}
  // 		}
  // 		if (selectedColumns.length > 0) {
  // 			selectedColumns = isIncludeMode
  // 				? selectedColumns.filter((c) => config.columns?.[c] === true)
  // 				: Object.keys(tableConfig.columns).filter((key) => !selectedColumns.includes(key));
  // 		}
  // 	} else {
  // 		// Select all columns if selection is not specified
  // 		selectedColumns = Object.keys(tableConfig.columns);
  // 	}
  // 	// for (const field of selectedColumns) {
  // 	// 	const column = tableConfig.columns[field]! as PgColumn;
  // 	// 	fieldsSelection.push({ tsKey: field, value: column });
  // 	// }
  // 	let initiallySelectedRelations: {
  // 		tsKey: string;
  // 		queryConfig: true | DBQueryConfig<'many', false>;
  // 		relation: Relation;
  // 	}[] = [];
  // 	// let selectedRelations: BuildRelationalQueryResult<PgTable, PgColumn>['selection'] = [];
  // 	// Figure out which relations to select
  // 	if (config.with) {
  // 		initiallySelectedRelations = Object.entries(config.with)
  // 			.filter((entry): entry is [typeof entry[0], NonNullable<typeof entry[1]>] => !!entry[1])
  // 			.map(([tsKey, queryConfig]) => ({ tsKey, queryConfig, relation: tableConfig.relations[tsKey]! }));
  // 	}
  // 	const manyRelations = initiallySelectedRelations.filter((r) =>
  // 		is(r.relation, Many)
  // 		&& (schema[tableNamesMap[r.relation.referencedTable[Table.Symbol.Name]]!]?.primaryKey.length ?? 0) > 0
  // 	);
  // 	// If this is the last Many relation (or there are no Many relations), we are on the innermost subquery level
  // 	const isInnermostQuery = manyRelations.length < 2;
  // 	const selectedExtras: {
  // 		tsKey: string;
  // 		value: SQL.Aliased;
  // 	}[] = [];
  // 	// Figure out which extras to select
  // 	if (isInnermostQuery && config.extras) {
  // 		const extras = typeof config.extras === 'function'
  // 			? config.extras(aliasedFields, { sql })
  // 			: config.extras;
  // 		for (const [tsKey, value] of Object.entries(extras)) {
  // 			selectedExtras.push({
  // 				tsKey,
  // 				value: mapColumnsInAliasedSQLToAlias(value, tableAlias),
  // 			});
  // 		}
  // 	}
  // 	// Transform `fieldsSelection` into `selection`
  // 	// `fieldsSelection` shouldn't be used after this point
  // 	// for (const { tsKey, value, isExtra } of fieldsSelection) {
  // 	// 	selection.push({
  // 	// 		dbKey: is(value, SQL.Aliased) ? value.fieldAlias : tableConfig.columns[tsKey]!.name,
  // 	// 		tsKey,
  // 	// 		field: is(value, Column) ? aliasedTableColumn(value, tableAlias) : value,
  // 	// 		relationTableTsKey: undefined,
  // 	// 		isJson: false,
  // 	// 		isExtra,
  // 	// 		selection: [],
  // 	// 	});
  // 	// }
  // 	let orderByOrig = typeof config.orderBy === 'function'
  // 		? config.orderBy(aliasedFields, orderByOperators)
  // 		: config.orderBy ?? [];
  // 	if (!Array.isArray(orderByOrig)) {
  // 		orderByOrig = [orderByOrig];
  // 	}
  // 	const orderBy = orderByOrig.map((orderByValue) => {
  // 		if (is(orderByValue, Column)) {
  // 			return aliasedTableColumn(orderByValue, tableAlias) as PgColumn;
  // 		}
  // 		return mapColumnsInSQLToAlias(orderByValue, tableAlias);
  // 	});
  // 	const limit = isInnermostQuery ? config.limit : undefined;
  // 	const offset = isInnermostQuery ? config.offset : undefined;
  // 	// For non-root queries without additional config except columns, return a table with selection
  // 	if (
  // 		!isRoot
  // 		&& initiallySelectedRelations.length === 0
  // 		&& selectedExtras.length === 0
  // 		&& !where
  // 		&& orderBy.length === 0
  // 		&& limit === undefined
  // 		&& offset === undefined
  // 	) {
  // 		return {
  // 			tableTsKey: tableConfig.tsName,
  // 			sql: table,
  // 			selection: selectedColumns.map((key) => ({
  // 				dbKey: tableConfig.columns[key]!.name,
  // 				tsKey: key,
  // 				field: tableConfig.columns[key] as PgColumn,
  // 				relationTableTsKey: undefined,
  // 				isJson: false,
  // 				selection: [],
  // 			})),
  // 		};
  // 	}
  // 	const selectedRelationsWithoutPK:
  // 	// Process all relations without primary keys, because they need to be joined differently and will all be on the same query level
  // 	for (
  // 		const {
  // 			tsKey: selectedRelationTsKey,
  // 			queryConfig: selectedRelationConfigValue,
  // 			relation,
  // 		} of initiallySelectedRelations
  // 	) {
  // 		const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
  // 		const relationTableName = relation.referencedTable[Table.Symbol.Name];
  // 		const relationTableTsName = tableNamesMap[relationTableName]!;
  // 		const relationTable = schema[relationTableTsName]!;
  // 		if (relationTable.primaryKey.length > 0) {
  // 			continue;
  // 		}
  // 		const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
  // 		const joinOn = and(
  // 			...normalizedRelation.fields.map((field, i) =>
  // 				eq(
  // 					aliasedTableColumn(normalizedRelation.references[i]!, relationTableAlias),
  // 					aliasedTableColumn(field, tableAlias),
  // 				)
  // 			),
  // 		);
  // 		const builtRelation = this.buildRelationalQueryWithoutPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table: fullSchema[relationTableTsName] as PgTable,
  // 			tableConfig: schema[relationTableTsName]!,
  // 			queryConfig: selectedRelationConfigValue,
  // 			tableAlias: relationTableAlias,
  // 			joinOn,
  // 			nestedQueryRelation: relation,
  // 		});
  // 		const field = sql`${sql.identifier(relationTableAlias)}.${sql.identifier('data')}`.as(selectedRelationTsKey);
  // 		joins.push({
  // 			on: sql`true`,
  // 			table: new Subquery(builtRelation.sql as SQL, {}, relationTableAlias),
  // 			alias: relationTableAlias,
  // 			joinType: 'left',
  // 			lateral: true,
  // 		});
  // 		selectedRelations.push({
  // 			dbKey: selectedRelationTsKey,
  // 			tsKey: selectedRelationTsKey,
  // 			field,
  // 			relationTableTsKey: relationTableTsName,
  // 			isJson: true,
  // 			selection: builtRelation.selection,
  // 		});
  // 	}
  // 	const oneRelations = initiallySelectedRelations.filter((r): r is typeof r & { relation: One } =>
  // 		is(r.relation, One)
  // 	);
  // 	// Process all One relations with PKs, because they can all be joined on the same level
  // 	for (
  // 		const {
  // 			tsKey: selectedRelationTsKey,
  // 			queryConfig: selectedRelationConfigValue,
  // 			relation,
  // 		} of oneRelations
  // 	) {
  // 		const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
  // 		const relationTableName = relation.referencedTable[Table.Symbol.Name];
  // 		const relationTableTsName = tableNamesMap[relationTableName]!;
  // 		const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
  // 		const relationTable = schema[relationTableTsName]!;
  // 		if (relationTable.primaryKey.length === 0) {
  // 			continue;
  // 		}
  // 		const joinOn = and(
  // 			...normalizedRelation.fields.map((field, i) =>
  // 				eq(
  // 					aliasedTableColumn(normalizedRelation.references[i]!, relationTableAlias),
  // 					aliasedTableColumn(field, tableAlias),
  // 				)
  // 			),
  // 		);
  // 		const builtRelation = this.buildRelationalQueryWithPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table: fullSchema[relationTableTsName] as PgTable,
  // 			tableConfig: schema[relationTableTsName]!,
  // 			queryConfig: selectedRelationConfigValue,
  // 			tableAlias: relationTableAlias,
  // 			joinOn,
  // 		});
  // 		const field = sql`case when ${sql.identifier(relationTableAlias)} is null then null else json_build_array(${
  // 			sql.join(
  // 				builtRelation.selection.map(({ field }) =>
  // 					is(field, SQL.Aliased)
  // 						? sql`${sql.identifier(relationTableAlias)}.${sql.identifier(field.fieldAlias)}`
  // 						: is(field, Column)
  // 						? aliasedTableColumn(field, relationTableAlias)
  // 						: field
  // 				),
  // 				sql`, `,
  // 			)
  // 		}) end`.as(selectedRelationTsKey);
  // 		const isLateralJoin = is(builtRelation.sql, SQL);
  // 		joins.push({
  // 			on: isLateralJoin ? sql`true` : joinOn,
  // 			table: is(builtRelation.sql, SQL)
  // 				? new Subquery(builtRelation.sql, {}, relationTableAlias)
  // 				: aliasedTable(builtRelation.sql, relationTableAlias),
  // 			alias: relationTableAlias,
  // 			joinType: 'left',
  // 			lateral: is(builtRelation.sql, SQL),
  // 		});
  // 		selectedRelations.push({
  // 			dbKey: selectedRelationTsKey,
  // 			tsKey: selectedRelationTsKey,
  // 			field,
  // 			relationTableTsKey: relationTableTsName,
  // 			isJson: true,
  // 			selection: builtRelation.selection,
  // 		});
  // 	}
  // 	let distinct: PgSelectConfig['distinct'];
  // 	let tableFrom: PgTable | Subquery = table;
  // 	// Process first Many relation - each one requires a nested subquery
  // 	const manyRelation = manyRelations[0];
  // 	if (manyRelation) {
  // 		const {
  // 			tsKey: selectedRelationTsKey,
  // 			queryConfig: selectedRelationQueryConfig,
  // 			relation,
  // 		} = manyRelation;
  // 		distinct = {
  // 			on: tableConfig.primaryKey.map((c) => aliasedTableColumn(c as PgColumn, tableAlias)),
  // 		};
  // 		const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
  // 		const relationTableName = relation.referencedTable[Table.Symbol.Name];
  // 		const relationTableTsName = tableNamesMap[relationTableName]!;
  // 		const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
  // 		const joinOn = and(
  // 			...normalizedRelation.fields.map((field, i) =>
  // 				eq(
  // 					aliasedTableColumn(normalizedRelation.references[i]!, relationTableAlias),
  // 					aliasedTableColumn(field, tableAlias),
  // 				)
  // 			),
  // 		);
  // 		const builtRelationJoin = this.buildRelationalQueryWithPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table: fullSchema[relationTableTsName] as PgTable,
  // 			tableConfig: schema[relationTableTsName]!,
  // 			queryConfig: selectedRelationQueryConfig,
  // 			tableAlias: relationTableAlias,
  // 			joinOn,
  // 		});
  // 		const builtRelationSelectionField = sql`case when ${
  // 			sql.identifier(relationTableAlias)
  // 		} is null then '[]' else json_agg(json_build_array(${
  // 			sql.join(
  // 				builtRelationJoin.selection.map(({ field }) =>
  // 					is(field, SQL.Aliased)
  // 						? sql`${sql.identifier(relationTableAlias)}.${sql.identifier(field.fieldAlias)}`
  // 						: is(field, Column)
  // 						? aliasedTableColumn(field, relationTableAlias)
  // 						: field
  // 				),
  // 				sql`, `,
  // 			)
  // 		})) over (partition by ${sql.join(distinct.on, sql`, `)}) end`.as(selectedRelationTsKey);
  // 		const isLateralJoin = is(builtRelationJoin.sql, SQL);
  // 		joins.push({
  // 			on: isLateralJoin ? sql`true` : joinOn,
  // 			table: isLateralJoin
  // 				? new Subquery(builtRelationJoin.sql as SQL, {}, relationTableAlias)
  // 				: aliasedTable(builtRelationJoin.sql as PgTable, relationTableAlias),
  // 			alias: relationTableAlias,
  // 			joinType: 'left',
  // 			lateral: isLateralJoin,
  // 		});
  // 		// Build the "from" subquery with the remaining Many relations
  // 		const builtTableFrom = this.buildRelationalQueryWithPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table,
  // 			tableConfig,
  // 			queryConfig: {
  // 				...config,
  // 				where: undefined,
  // 				orderBy: undefined,
  // 				limit: undefined,
  // 				offset: undefined,
  // 				with: manyRelations.slice(1).reduce<NonNullable<typeof config['with']>>(
  // 					(result, { tsKey, queryConfig: configValue }) => {
  // 						result[tsKey] = configValue;
  // 						return result;
  // 					},
  // 					{},
  // 				),
  // 			},
  // 			tableAlias,
  // 		});
  // 		selectedRelations.push({
  // 			dbKey: selectedRelationTsKey,
  // 			tsKey: selectedRelationTsKey,
  // 			field: builtRelationSelectionField,
  // 			relationTableTsKey: relationTableTsName,
  // 			isJson: true,
  // 			selection: builtRelationJoin.selection,
  // 		});
  // 		// selection = builtTableFrom.selection.map((item) =>
  // 		// 	is(item.field, SQL.Aliased)
  // 		// 		? { ...item, field: sql`${sql.identifier(tableAlias)}.${sql.identifier(item.field.fieldAlias)}` }
  // 		// 		: item
  // 		// );
  // 		// selectionForBuild = [{
  // 		// 	dbKey: '*',
  // 		// 	tsKey: '*',
  // 		// 	field: sql`${sql.identifier(tableAlias)}.*`,
  // 		// 	selection: [],
  // 		// 	isJson: false,
  // 		// 	relationTableTsKey: undefined,
  // 		// }];
  // 		// const newSelectionItem: (typeof selection)[number] = {
  // 		// 	dbKey: selectedRelationTsKey,
  // 		// 	tsKey: selectedRelationTsKey,
  // 		// 	field,
  // 		// 	relationTableTsKey: relationTableTsName,
  // 		// 	isJson: true,
  // 		// 	selection: builtRelationJoin.selection,
  // 		// };
  // 		// selection.push(newSelectionItem);
  // 		// selectionForBuild.push(newSelectionItem);
  // 		tableFrom = is(builtTableFrom.sql, PgTable)
  // 			? builtTableFrom.sql
  // 			: new Subquery(builtTableFrom.sql, {}, tableAlias);
  // 	}
  // 	if (selectedColumns.length === 0 && selectedRelations.length === 0 && selectedExtras.length === 0) {
  // 		throw new DrizzleError(`No fields selected for table "${tableConfig.tsName}" ("${tableAlias}")`);
  // 	}
  // 	let selection: BuildRelationalQueryResult<PgTable, PgColumn>['selection'];
  // 	function prepareSelectedColumns() {
  // 		return selectedColumns.map((key) => ({
  // 			dbKey: tableConfig.columns[key]!.name,
  // 			tsKey: key,
  // 			field: tableConfig.columns[key] as PgColumn,
  // 			relationTableTsKey: undefined,
  // 			isJson: false,
  // 			selection: [],
  // 		}));
  // 	}
  // 	function prepareSelectedExtras() {
  // 		return selectedExtras.map((item) => ({
  // 			dbKey: item.value.fieldAlias,
  // 			tsKey: item.tsKey,
  // 			field: item.value,
  // 			relationTableTsKey: undefined,
  // 			isJson: false,
  // 			selection: [],
  // 		}));
  // 	}
  // 	if (isRoot) {
  // 		selection = [
  // 			...prepareSelectedColumns(),
  // 			...prepareSelectedExtras(),
  // 		];
  // 	}
  // 	if (hasUserDefinedWhere || orderBy.length > 0) {
  // 		tableFrom = new Subquery(
  // 			this.buildSelectQuery({
  // 				table: is(tableFrom, PgTable) ? aliasedTable(tableFrom, tableAlias) : tableFrom,
  // 				fields: {},
  // 				fieldsFlat: selectionForBuild.map(({ field }) => ({
  // 					path: [],
  // 					field: is(field, Column) ? aliasedTableColumn(field, tableAlias) : field,
  // 				})),
  // 				joins,
  // 				distinct,
  // 			}),
  // 			{},
  // 			tableAlias,
  // 		);
  // 		selectionForBuild = selection.map((item) =>
  // 			is(item.field, SQL.Aliased)
  // 				? { ...item, field: sql`${sql.identifier(tableAlias)}.${sql.identifier(item.field.fieldAlias)}` }
  // 				: item
  // 		);
  // 		joins = [];
  // 		distinct = undefined;
  // 	}
  // 	const result = this.buildSelectQuery({
  // 		table: is(tableFrom, PgTable) ? aliasedTable(tableFrom, tableAlias) : tableFrom,
  // 		fields: {},
  // 		fieldsFlat: selectionForBuild.map(({ field }) => ({
  // 			path: [],
  // 			field: is(field, Column) ? aliasedTableColumn(field, tableAlias) : field,
  // 		})),
  // 		where,
  // 		limit,
  // 		offset,
  // 		joins,
  // 		orderBy,
  // 		distinct,
  // 	});
  // 	return {
  // 		tableTsKey: tableConfig.tsName,
  // 		sql: result,
  // 		selection,
  // 	};
  // }
  buildRelationalQueryWithoutPK({
    fullSchema,
    schema,
    tableNamesMap,
    table,
    tableConfig,
    queryConfig: config,
    tableAlias,
    nestedQueryRelation,
    joinOn
  }) {
    let selection = [];
    let limit, offset, orderBy = [], where;
    const joins = [];
    if (config === true) {
      const selectionEntries = Object.entries(tableConfig.columns);
      selection = selectionEntries.map(([key, value]) => ({
        dbKey: value.name,
        tsKey: key,
        field: aliasedTableColumn(value, tableAlias),
        relationTableTsKey: void 0,
        isJson: false,
        selection: []
      }));
    } else {
      const aliasedColumns = Object.fromEntries(
        Object.entries(tableConfig.columns).map(([key, value]) => [key, aliasedTableColumn(value, tableAlias)])
      );
      if (config.where) {
        const whereSql = typeof config.where === "function" ? config.where(aliasedColumns, getOperators()) : config.where;
        where = whereSql && mapColumnsInSQLToAlias(whereSql, tableAlias);
      }
      const fieldsSelection = [];
      let selectedColumns = [];
      if (config.columns) {
        let isIncludeMode = false;
        for (const [field, value] of Object.entries(config.columns)) {
          if (value === void 0) {
            continue;
          }
          if (field in tableConfig.columns) {
            if (!isIncludeMode && value === true) {
              isIncludeMode = true;
            }
            selectedColumns.push(field);
          }
        }
        if (selectedColumns.length > 0) {
          selectedColumns = isIncludeMode ? selectedColumns.filter((c) => config.columns?.[c] === true) : Object.keys(tableConfig.columns).filter((key) => !selectedColumns.includes(key));
        }
      } else {
        selectedColumns = Object.keys(tableConfig.columns);
      }
      for (const field of selectedColumns) {
        const column = tableConfig.columns[field];
        fieldsSelection.push({ tsKey: field, value: column });
      }
      let selectedRelations = [];
      if (config.with) {
        selectedRelations = Object.entries(config.with).filter((entry) => !!entry[1]).map(([tsKey, queryConfig]) => ({ tsKey, queryConfig, relation: tableConfig.relations[tsKey] }));
      }
      let extras;
      if (config.extras) {
        extras = typeof config.extras === "function" ? config.extras(aliasedColumns, { sql }) : config.extras;
        for (const [tsKey, value] of Object.entries(extras)) {
          fieldsSelection.push({
            tsKey,
            value: mapColumnsInAliasedSQLToAlias(value, tableAlias)
          });
        }
      }
      for (const { tsKey, value } of fieldsSelection) {
        selection.push({
          dbKey: is(value, SQL.Aliased) ? value.fieldAlias : tableConfig.columns[tsKey].name,
          tsKey,
          field: is(value, Column) ? aliasedTableColumn(value, tableAlias) : value,
          relationTableTsKey: void 0,
          isJson: false,
          selection: []
        });
      }
      let orderByOrig = typeof config.orderBy === "function" ? config.orderBy(aliasedColumns, getOrderByOperators()) : config.orderBy ?? [];
      if (!Array.isArray(orderByOrig)) {
        orderByOrig = [orderByOrig];
      }
      orderBy = orderByOrig.map((orderByValue) => {
        if (is(orderByValue, Column)) {
          return aliasedTableColumn(orderByValue, tableAlias);
        }
        return mapColumnsInSQLToAlias(orderByValue, tableAlias);
      });
      limit = config.limit;
      offset = config.offset;
      for (const {
        tsKey: selectedRelationTsKey,
        queryConfig: selectedRelationConfigValue,
        relation
      } of selectedRelations) {
        const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
        const relationTableName = getTableUniqueName(relation.referencedTable);
        const relationTableTsName = tableNamesMap[relationTableName];
        const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
        const joinOn2 = and(
          ...normalizedRelation.fields.map(
            (field2, i) => eq(
              aliasedTableColumn(normalizedRelation.references[i], relationTableAlias),
              aliasedTableColumn(field2, tableAlias)
            )
          )
        );
        const builtRelation = this.buildRelationalQueryWithoutPK({
          fullSchema,
          schema,
          tableNamesMap,
          table: fullSchema[relationTableTsName],
          tableConfig: schema[relationTableTsName],
          queryConfig: is(relation, One) ? selectedRelationConfigValue === true ? { limit: 1 } : { ...selectedRelationConfigValue, limit: 1 } : selectedRelationConfigValue,
          tableAlias: relationTableAlias,
          joinOn: joinOn2,
          nestedQueryRelation: relation
        });
        const field = sql`${sql.identifier(relationTableAlias)}.${sql.identifier("data")}`.as(selectedRelationTsKey);
        joins.push({
          on: sql`true`,
          table: new Subquery(builtRelation.sql, {}, relationTableAlias),
          alias: relationTableAlias,
          joinType: "left",
          lateral: true
        });
        selection.push({
          dbKey: selectedRelationTsKey,
          tsKey: selectedRelationTsKey,
          field,
          relationTableTsKey: relationTableTsName,
          isJson: true,
          selection: builtRelation.selection
        });
      }
    }
    if (selection.length === 0) {
      throw new DrizzleError({ message: `No fields selected for table "${tableConfig.tsName}" ("${tableAlias}")` });
    }
    let result;
    where = and(joinOn, where);
    if (nestedQueryRelation) {
      let field = sql`json_build_array(${sql.join(
        selection.map(
          ({ field: field2, tsKey, isJson }) => isJson ? sql`${sql.identifier(`${tableAlias}_${tsKey}`)}.${sql.identifier("data")}` : is(field2, SQL.Aliased) ? field2.sql : field2
        ),
        sql`, `
      )})`;
      if (is(nestedQueryRelation, Many)) {
        field = sql`coalesce(json_agg(${field}${orderBy.length > 0 ? sql` order by ${sql.join(orderBy, sql`, `)}` : void 0}), '[]'::json)`;
      }
      const nestedSelection = [{
        dbKey: "data",
        tsKey: "data",
        field: field.as("data"),
        isJson: true,
        relationTableTsKey: tableConfig.tsName,
        selection
      }];
      const needsSubquery = limit !== void 0 || offset !== void 0 || orderBy.length > 0;
      if (needsSubquery) {
        result = this.buildSelectQuery({
          table: aliasedTable(table, tableAlias),
          fields: {},
          fieldsFlat: [{
            path: [],
            field: sql.raw("*")
          }],
          where,
          limit,
          offset,
          orderBy,
          setOperators: []
        });
        where = void 0;
        limit = void 0;
        offset = void 0;
        orderBy = [];
      } else {
        result = aliasedTable(table, tableAlias);
      }
      result = this.buildSelectQuery({
        table: is(result, PgTable) ? result : new Subquery(result, {}, tableAlias),
        fields: {},
        fieldsFlat: nestedSelection.map(({ field: field2 }) => ({
          path: [],
          field: is(field2, Column) ? aliasedTableColumn(field2, tableAlias) : field2
        })),
        joins,
        where,
        limit,
        offset,
        orderBy,
        setOperators: []
      });
    } else {
      result = this.buildSelectQuery({
        table: aliasedTable(table, tableAlias),
        fields: {},
        fieldsFlat: selection.map(({ field }) => ({
          path: [],
          field: is(field, Column) ? aliasedTableColumn(field, tableAlias) : field
        })),
        joins,
        where,
        limit,
        offset,
        orderBy,
        setOperators: []
      });
    }
    return {
      tableTsKey: tableConfig.tsName,
      sql: result,
      selection
    };
  }
};
var TypedQueryBuilder = class {
  static [entityKind] = "TypedQueryBuilder";
  /** @internal */
  getSelectedFields() {
    return this._.selectedFields;
  }
};
var PgSelectBuilder = class {
  static [entityKind] = "PgSelectBuilder";
  fields;
  session;
  dialect;
  withList = [];
  distinct;
  constructor(config) {
    this.fields = config.fields;
    this.session = config.session;
    this.dialect = config.dialect;
    if (config.withList) {
      this.withList = config.withList;
    }
    this.distinct = config.distinct;
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  /**
   * Specify the table, subquery, or other target that you're
   * building a select query against.
   *
   * {@link https://www.postgresql.org/docs/current/sql-select.html#SQL-FROM | Postgres from documentation}
   */
  from(source) {
    const isPartialSelect = !!this.fields;
    const src = source;
    let fields;
    if (this.fields) {
      fields = this.fields;
    } else if (is(src, Subquery)) {
      fields = Object.fromEntries(
        Object.keys(src._.selectedFields).map((key) => [key, src[key]])
      );
    } else if (is(src, PgViewBase)) {
      fields = src[ViewBaseConfig].selectedFields;
    } else if (is(src, SQL)) {
      fields = {};
    } else {
      fields = getTableColumns(src);
    }
    return new PgSelectBase({
      table: src,
      fields,
      isPartialSelect,
      session: this.session,
      dialect: this.dialect,
      withList: this.withList,
      distinct: this.distinct
    }).setToken(this.authToken);
  }
};
var PgSelectQueryBuilderBase = class extends TypedQueryBuilder {
  static [entityKind] = "PgSelectQueryBuilder";
  _;
  config;
  joinsNotNullableMap;
  tableName;
  isPartialSelect;
  session;
  dialect;
  cacheConfig = void 0;
  usedTables = /* @__PURE__ */ new Set();
  constructor({ table, fields, isPartialSelect, session, dialect, withList, distinct }) {
    super();
    this.config = {
      withList,
      table,
      fields: { ...fields },
      distinct,
      setOperators: []
    };
    this.isPartialSelect = isPartialSelect;
    this.session = session;
    this.dialect = dialect;
    this._ = {
      selectedFields: fields,
      config: this.config
    };
    this.tableName = getTableLikeName(table);
    this.joinsNotNullableMap = typeof this.tableName === "string" ? { [this.tableName]: true } : {};
    for (const item of extractUsedTable(table)) this.usedTables.add(item);
  }
  /** @internal */
  getUsedTables() {
    return [...this.usedTables];
  }
  createJoin(joinType, lateral) {
    return (table, on) => {
      const baseTableName = this.tableName;
      const tableName = getTableLikeName(table);
      for (const item of extractUsedTable(table)) this.usedTables.add(item);
      if (typeof tableName === "string" && this.config.joins?.some((join) => join.alias === tableName)) {
        throw new Error(`Alias "${tableName}" is already used in this query`);
      }
      if (!this.isPartialSelect) {
        if (Object.keys(this.joinsNotNullableMap).length === 1 && typeof baseTableName === "string") {
          this.config.fields = {
            [baseTableName]: this.config.fields
          };
        }
        if (typeof tableName === "string" && !is(table, SQL)) {
          const selection = is(table, Subquery) ? table._.selectedFields : is(table, View) ? table[ViewBaseConfig].selectedFields : table[Table.Symbol.Columns];
          this.config.fields[tableName] = selection;
        }
      }
      if (typeof on === "function") {
        on = on(
          new Proxy(
            this.config.fields,
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          )
        );
      }
      if (!this.config.joins) {
        this.config.joins = [];
      }
      this.config.joins.push({ on, table, joinType, alias: tableName, lateral });
      if (typeof tableName === "string") {
        switch (joinType) {
          case "left": {
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
          case "right": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "cross":
          case "inner": {
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "full": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
        }
      }
      return this;
    };
  }
  /**
   * Executes a `left join` operation by adding another table to the current query.
   *
   * Calling this method associates each row of the table with the corresponding row from the joined table, if a match is found. If no matching row exists, it sets all columns of the joined table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#left-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User; pets: Pet | null; }[] = await db.select()
   *   .from(users)
   *   .leftJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number | null; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .leftJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  leftJoin = this.createJoin("left", false);
  /**
   * Executes a `left join lateral` operation by adding subquery to the current query.
   *
   * A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
   *
   * Calling this method associates each row of the table with the corresponding row from the joined table, if a match is found. If no matching row exists, it sets all columns of the joined table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#left-join-lateral}
   *
   * @param table the subquery to join.
   * @param on the `on` clause.
   */
  leftJoinLateral = this.createJoin("left", true);
  /**
   * Executes a `right join` operation by adding another table to the current query.
   *
   * Calling this method associates each row of the joined table with the corresponding row from the main table, if a match is found. If no matching row exists, it sets all columns of the main table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#right-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User | null; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .rightJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number | null; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .rightJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  rightJoin = this.createJoin("right", false);
  /**
   * Executes an `inner join` operation, creating a new table by combining rows from two tables that have matching values.
   *
   * Calling this method retrieves rows that have corresponding entries in both joined tables. Rows without matching entries in either table are excluded, resulting in a table that includes only matching pairs.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#inner-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .innerJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .innerJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  innerJoin = this.createJoin("inner", false);
  /**
   * Executes an `inner join lateral` operation, creating a new table by combining rows from two queries that have matching values.
   *
   * A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
   *
   * Calling this method retrieves rows that have corresponding entries in both joined tables. Rows without matching entries in either table are excluded, resulting in a table that includes only matching pairs.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#inner-join-lateral}
   *
   * @param table the subquery to join.
   * @param on the `on` clause.
   */
  innerJoinLateral = this.createJoin("inner", true);
  /**
   * Executes a `full join` operation by combining rows from two tables into a new table.
   *
   * Calling this method retrieves all rows from both main and joined tables, merging rows with matching values and filling in `null` for non-matching columns.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#full-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User | null; pets: Pet | null; }[] = await db.select()
   *   .from(users)
   *   .fullJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number | null; petId: number | null; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .fullJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  fullJoin = this.createJoin("full", false);
  /**
   * Executes a `cross join` operation by combining rows from two tables into a new table.
   *
   * Calling this method retrieves all rows from both main and joined tables, merging all rows from each table.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#cross-join}
   *
   * @param table the table to join.
   *
   * @example
   *
   * ```ts
   * // Select all users, each user with every pet
   * const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .crossJoin(pets)
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .crossJoin(pets)
   * ```
   */
  crossJoin = this.createJoin("cross", false);
  /**
   * Executes a `cross join lateral` operation by combining rows from two queries into a new table.
   *
   * A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
   *
   * Calling this method retrieves all rows from both main and joined queries, merging all rows from each query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#cross-join-lateral}
   *
   * @param table the query to join.
   */
  crossJoinLateral = this.createJoin("cross", true);
  createSetOperator(type, isAll) {
    return (rightSelection) => {
      const rightSelect = typeof rightSelection === "function" ? rightSelection(getPgSetOperators()) : rightSelection;
      if (!haveSameKeys(this.getSelectedFields(), rightSelect.getSelectedFields())) {
        throw new Error(
          "Set operator error (union / intersect / except): selected fields are not the same or are in a different order"
        );
      }
      this.config.setOperators.push({ type, isAll, rightSelect });
      return this;
    };
  }
  /**
   * Adds `union` set operator to the query.
   *
   * Calling this method will combine the result sets of the `select` statements and remove any duplicate rows that appear across them.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#union}
   *
   * @example
   *
   * ```ts
   * // Select all unique names from customers and users tables
   * await db.select({ name: users.name })
   *   .from(users)
   *   .union(
   *     db.select({ name: customers.name }).from(customers)
   *   );
   * // or
   * import { union } from 'drizzle-orm/pg-core'
   *
   * await union(
   *   db.select({ name: users.name }).from(users),
   *   db.select({ name: customers.name }).from(customers)
   * );
   * ```
   */
  union = this.createSetOperator("union", false);
  /**
   * Adds `union all` set operator to the query.
   *
   * Calling this method will combine the result-set of the `select` statements and keep all duplicate rows that appear across them.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#union-all}
   *
   * @example
   *
   * ```ts
   * // Select all transaction ids from both online and in-store sales
   * await db.select({ transaction: onlineSales.transactionId })
   *   .from(onlineSales)
   *   .unionAll(
   *     db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
   *   );
   * // or
   * import { unionAll } from 'drizzle-orm/pg-core'
   *
   * await unionAll(
   *   db.select({ transaction: onlineSales.transactionId }).from(onlineSales),
   *   db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
   * );
   * ```
   */
  unionAll = this.createSetOperator("union", true);
  /**
   * Adds `intersect` set operator to the query.
   *
   * Calling this method will retain only the rows that are present in both result sets and eliminate duplicates.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect}
   *
   * @example
   *
   * ```ts
   * // Select course names that are offered in both departments A and B
   * await db.select({ courseName: depA.courseName })
   *   .from(depA)
   *   .intersect(
   *     db.select({ courseName: depB.courseName }).from(depB)
   *   );
   * // or
   * import { intersect } from 'drizzle-orm/pg-core'
   *
   * await intersect(
   *   db.select({ courseName: depA.courseName }).from(depA),
   *   db.select({ courseName: depB.courseName }).from(depB)
   * );
   * ```
   */
  intersect = this.createSetOperator("intersect", false);
  /**
   * Adds `intersect all` set operator to the query.
   *
   * Calling this method will retain only the rows that are present in both result sets including all duplicates.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect-all}
   *
   * @example
   *
   * ```ts
   * // Select all products and quantities that are ordered by both regular and VIP customers
   * await db.select({
   *   productId: regularCustomerOrders.productId,
   *   quantityOrdered: regularCustomerOrders.quantityOrdered
   * })
   * .from(regularCustomerOrders)
   * .intersectAll(
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered
   *   })
   *   .from(vipCustomerOrders)
   * );
   * // or
   * import { intersectAll } from 'drizzle-orm/pg-core'
   *
   * await intersectAll(
   *   db.select({
   *     productId: regularCustomerOrders.productId,
   *     quantityOrdered: regularCustomerOrders.quantityOrdered
   *   })
   *   .from(regularCustomerOrders),
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered
   *   })
   *   .from(vipCustomerOrders)
   * );
   * ```
   */
  intersectAll = this.createSetOperator("intersect", true);
  /**
   * Adds `except` set operator to the query.
   *
   * Calling this method will retrieve all unique rows from the left query, except for the rows that are present in the result set of the right query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#except}
   *
   * @example
   *
   * ```ts
   * // Select all courses offered in department A but not in department B
   * await db.select({ courseName: depA.courseName })
   *   .from(depA)
   *   .except(
   *     db.select({ courseName: depB.courseName }).from(depB)
   *   );
   * // or
   * import { except } from 'drizzle-orm/pg-core'
   *
   * await except(
   *   db.select({ courseName: depA.courseName }).from(depA),
   *   db.select({ courseName: depB.courseName }).from(depB)
   * );
   * ```
   */
  except = this.createSetOperator("except", false);
  /**
   * Adds `except all` set operator to the query.
   *
   * Calling this method will retrieve all rows from the left query, except for the rows that are present in the result set of the right query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#except-all}
   *
   * @example
   *
   * ```ts
   * // Select all products that are ordered by regular customers but not by VIP customers
   * await db.select({
   *   productId: regularCustomerOrders.productId,
   *   quantityOrdered: regularCustomerOrders.quantityOrdered,
   * })
   * .from(regularCustomerOrders)
   * .exceptAll(
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered,
   *   })
   *   .from(vipCustomerOrders)
   * );
   * // or
   * import { exceptAll } from 'drizzle-orm/pg-core'
   *
   * await exceptAll(
   *   db.select({
   *     productId: regularCustomerOrders.productId,
   *     quantityOrdered: regularCustomerOrders.quantityOrdered
   *   })
   *   .from(regularCustomerOrders),
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered
   *   })
   *   .from(vipCustomerOrders)
   * );
   * ```
   */
  exceptAll = this.createSetOperator("except", true);
  /** @internal */
  addSetOperators(setOperators) {
    this.config.setOperators.push(...setOperators);
    return this;
  }
  /**
   * Adds a `where` clause to the query.
   *
   * Calling this method will select only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#filtering}
   *
   * @param where the `where` clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be selected.
   *
   * ```ts
   * // Select all cars with green color
   * await db.select().from(cars).where(eq(cars.color, 'green'));
   * // or
   * await db.select().from(cars).where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Select all BMW cars with a green color
   * await db.select().from(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Select all cars with the green or blue color
   * await db.select().from(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    if (typeof where === "function") {
      where = where(
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
        )
      );
    }
    this.config.where = where;
    return this;
  }
  /**
   * Adds a `having` clause to the query.
   *
   * Calling this method will select only those rows that fulfill a specified condition. It is typically used with aggregate functions to filter the aggregated data based on a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#aggregations}
   *
   * @param having the `having` clause.
   *
   * @example
   *
   * ```ts
   * // Select all brands with more than one car
   * await db.select({
   * 	brand: cars.brand,
   * 	count: sql<number>`cast(count(${cars.id}) as int)`,
   * })
   *   .from(cars)
   *   .groupBy(cars.brand)
   *   .having(({ count }) => gt(count, 1));
   * ```
   */
  having(having) {
    if (typeof having === "function") {
      having = having(
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
        )
      );
    }
    this.config.having = having;
    return this;
  }
  groupBy(...columns) {
    if (typeof columns[0] === "function") {
      const groupBy = columns[0](
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      this.config.groupBy = Array.isArray(groupBy) ? groupBy : [groupBy];
    } else {
      this.config.groupBy = columns;
    }
    return this;
  }
  orderBy(...columns) {
    if (typeof columns[0] === "function") {
      const orderBy = columns[0](
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      const orderByArray = Array.isArray(orderBy) ? orderBy : [orderBy];
      if (this.config.setOperators.length > 0) {
        this.config.setOperators.at(-1).orderBy = orderByArray;
      } else {
        this.config.orderBy = orderByArray;
      }
    } else {
      const orderByArray = columns;
      if (this.config.setOperators.length > 0) {
        this.config.setOperators.at(-1).orderBy = orderByArray;
      } else {
        this.config.orderBy = orderByArray;
      }
    }
    return this;
  }
  /**
   * Adds a `limit` clause to the query.
   *
   * Calling this method will set the maximum number of rows that will be returned by this query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
   *
   * @param limit the `limit` clause.
   *
   * @example
   *
   * ```ts
   * // Get the first 10 people from this query.
   * await db.select().from(people).limit(10);
   * ```
   */
  limit(limit) {
    if (this.config.setOperators.length > 0) {
      this.config.setOperators.at(-1).limit = limit;
    } else {
      this.config.limit = limit;
    }
    return this;
  }
  /**
   * Adds an `offset` clause to the query.
   *
   * Calling this method will skip a number of rows when returning results from this query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
   *
   * @param offset the `offset` clause.
   *
   * @example
   *
   * ```ts
   * // Get the 10th-20th people from this query.
   * await db.select().from(people).offset(10).limit(10);
   * ```
   */
  offset(offset) {
    if (this.config.setOperators.length > 0) {
      this.config.setOperators.at(-1).offset = offset;
    } else {
      this.config.offset = offset;
    }
    return this;
  }
  /**
   * Adds a `for` clause to the query.
   *
   * Calling this method will specify a lock strength for this query that controls how strictly it acquires exclusive access to the rows being queried.
   *
   * See docs: {@link https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE}
   *
   * @param strength the lock strength.
   * @param config the lock configuration.
   */
  for(strength, config = {}) {
    this.config.lockingClause = { strength, config };
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildSelectQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  as(alias) {
    const usedTables = [];
    usedTables.push(...extractUsedTable(this.config.table));
    if (this.config.joins) {
      for (const it of this.config.joins) usedTables.push(...extractUsedTable(it.table));
    }
    return new Proxy(
      new Subquery(this.getSQL(), this.config.fields, alias, false, [...new Set(usedTables)]),
      new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
    );
  }
  /** @internal */
  getSelectedFields() {
    return new Proxy(
      this.config.fields,
      new SelectionProxyHandler({ alias: this.tableName, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
    );
  }
  $dynamic() {
    return this;
  }
  $withCache(config) {
    this.cacheConfig = config === void 0 ? { config: {}, enable: true, autoInvalidate: true } : config === false ? { enable: false } : { enable: true, autoInvalidate: true, ...config };
    return this;
  }
};
var PgSelectBase = class extends PgSelectQueryBuilderBase {
  static [entityKind] = "PgSelect";
  /** @internal */
  _prepare(name) {
    const { session, config, dialect, joinsNotNullableMap, authToken, cacheConfig, usedTables } = this;
    if (!session) {
      throw new Error("Cannot execute a query on a query builder. Please use a database instance instead.");
    }
    const { fields } = config;
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      const fieldsList = orderSelectedFields(fields);
      const query = session.prepareQuery(dialect.sqlToQuery(this.getSQL()), fieldsList, name, true, void 0, {
        type: "select",
        tables: [...usedTables]
      }, cacheConfig);
      query.joinsNotNullableMap = joinsNotNullableMap;
      return query.setToken(authToken);
    });
  }
  /**
   * Create a prepared statement for this query. This allows
   * the database to remember this query for the given session
   * and call it by name, rather than specifying the full query.
   *
   * {@link https://www.postgresql.org/docs/current/sql-prepare.html | Postgres prepare documentation}
   */
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
};
applyMixins(PgSelectBase, [QueryPromise]);
function createSetOperator(type, isAll) {
  return (leftSelect, rightSelect, ...restSelects) => {
    const setOperators = [rightSelect, ...restSelects].map((select) => ({
      type,
      isAll,
      rightSelect: select
    }));
    for (const setOperator of setOperators) {
      if (!haveSameKeys(leftSelect.getSelectedFields(), setOperator.rightSelect.getSelectedFields())) {
        throw new Error(
          "Set operator error (union / intersect / except): selected fields are not the same or are in a different order"
        );
      }
    }
    return leftSelect.addSetOperators(setOperators);
  };
}
var getPgSetOperators = () => ({
  union,
  unionAll,
  intersect,
  intersectAll,
  except,
  exceptAll
});
var union = createSetOperator("union", false);
var unionAll = createSetOperator("union", true);
var intersect = createSetOperator("intersect", false);
var intersectAll = createSetOperator("intersect", true);
var except = createSetOperator("except", false);
var exceptAll = createSetOperator("except", true);
var QueryBuilder = class {
  static [entityKind] = "PgQueryBuilder";
  dialect;
  dialectConfig;
  constructor(dialect) {
    this.dialect = is(dialect, PgDialect) ? dialect : void 0;
    this.dialectConfig = is(dialect, PgDialect) ? void 0 : dialect;
  }
  $with = (alias, selection) => {
    const queryBuilder = this;
    const as = (qb) => {
      if (typeof qb === "function") {
        qb = qb(queryBuilder);
      }
      return new Proxy(
        new WithSubquery(
          qb.getSQL(),
          selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}),
          alias,
          true
        ),
        new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
      );
    };
    return { as };
  };
  with(...queries) {
    const self = this;
    function select(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        withList: queries
      });
    }
    function selectDistinct(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        distinct: true
      });
    }
    function selectDistinctOn(on, fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        distinct: { on }
      });
    }
    return { select, selectDistinct, selectDistinctOn };
  }
  select(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: void 0,
      dialect: this.getDialect()
    });
  }
  selectDistinct(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: void 0,
      dialect: this.getDialect(),
      distinct: true
    });
  }
  selectDistinctOn(on, fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: void 0,
      dialect: this.getDialect(),
      distinct: { on }
    });
  }
  // Lazy load dialect to avoid circular dependency
  getDialect() {
    if (!this.dialect) {
      this.dialect = new PgDialect(this.dialectConfig);
    }
    return this.dialect;
  }
};
function extractUsedTable(table) {
  if (is(table, PgTable)) {
    return [table[Schema] ? `${table[Schema]}.${table[Table.Symbol.BaseName]}` : table[Table.Symbol.BaseName]];
  }
  if (is(table, Subquery)) {
    return table._.usedTables ?? [];
  }
  if (is(table, SQL)) {
    return table.usedTables ?? [];
  }
  return [];
}
var PgDeleteBase = class extends QueryPromise {
  constructor(table, session, dialect, withList) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { table, withList };
  }
  static [entityKind] = "PgDelete";
  config;
  cacheConfig;
  /**
   * Adds a `where` clause to the query.
   *
   * Calling this method will delete only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/delete}
   *
   * @param where the `where` clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be deleted.
   *
   * ```ts
   * // Delete all cars with green color
   * await db.delete(cars).where(eq(cars.color, 'green'));
   * // or
   * await db.delete(cars).where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Delete all BMW cars with a green color
   * await db.delete(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Delete all cars with the green or blue color
   * await db.delete(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    this.config.where = where;
    return this;
  }
  returning(fields = this.config.table[Table.Symbol.Columns]) {
    this.config.returningFields = fields;
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildDeleteQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      return this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), this.config.returning, name, true, void 0, {
        type: "delete",
        tables: extractUsedTable(this.config.table)
      }, this.cacheConfig);
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
  /** @internal */
  getSelectedFields() {
    return this.config.returningFields ? new Proxy(
      this.config.returningFields,
      new SelectionProxyHandler({
        alias: getTableName(this.config.table),
        sqlAliasedBehavior: "alias",
        sqlBehavior: "error"
      })
    ) : void 0;
  }
  $dynamic() {
    return this;
  }
};
var PgInsertBuilder = class {
  constructor(table, session, dialect, withList, overridingSystemValue_) {
    this.table = table;
    this.session = session;
    this.dialect = dialect;
    this.withList = withList;
    this.overridingSystemValue_ = overridingSystemValue_;
  }
  static [entityKind] = "PgInsertBuilder";
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  overridingSystemValue() {
    this.overridingSystemValue_ = true;
    return this;
  }
  values(values) {
    values = Array.isArray(values) ? values : [values];
    if (values.length === 0) {
      throw new Error("values() must be called with at least one value");
    }
    const mappedValues = values.map((entry) => {
      const result = {};
      const cols = this.table[Table.Symbol.Columns];
      for (const colKey of Object.keys(entry)) {
        const colValue = entry[colKey];
        result[colKey] = is(colValue, SQL) ? colValue : new Param(colValue, cols[colKey]);
      }
      return result;
    });
    return new PgInsertBase(
      this.table,
      mappedValues,
      this.session,
      this.dialect,
      this.withList,
      false,
      this.overridingSystemValue_
    ).setToken(this.authToken);
  }
  select(selectQuery) {
    const select = typeof selectQuery === "function" ? selectQuery(new QueryBuilder()) : selectQuery;
    if (!is(select, SQL) && !haveSameKeys(this.table[Columns], select._.selectedFields)) {
      throw new Error(
        "Insert select error: selected fields are not the same or are in a different order compared to the table definition"
      );
    }
    return new PgInsertBase(this.table, select, this.session, this.dialect, this.withList, true);
  }
};
var PgInsertBase = class extends QueryPromise {
  constructor(table, values, session, dialect, withList, select, overridingSystemValue_) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { table, values, withList, select, overridingSystemValue_ };
  }
  static [entityKind] = "PgInsert";
  config;
  cacheConfig;
  returning(fields = this.config.table[Table.Symbol.Columns]) {
    this.config.returningFields = fields;
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /**
   * Adds an `on conflict do nothing` clause to the query.
   *
   * Calling this method simply avoids inserting a row as its alternative action.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert#on-conflict-do-nothing}
   *
   * @param config The `target` and `where` clauses.
   *
   * @example
   * ```ts
   * // Insert one row and cancel the insert if there's a conflict
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoNothing();
   *
   * // Explicitly specify conflict target
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoNothing({ target: cars.id });
   * ```
   */
  onConflictDoNothing(config = {}) {
    if (config.target === void 0) {
      this.config.onConflict = sql`do nothing`;
    } else {
      let targetColumn = "";
      targetColumn = Array.isArray(config.target) ? config.target.map((it) => this.dialect.escapeName(this.dialect.casing.getColumnCasing(it))).join(",") : this.dialect.escapeName(this.dialect.casing.getColumnCasing(config.target));
      const whereSql = config.where ? sql` where ${config.where}` : void 0;
      this.config.onConflict = sql`(${sql.raw(targetColumn)})${whereSql} do nothing`;
    }
    return this;
  }
  /**
   * Adds an `on conflict do update` clause to the query.
   *
   * Calling this method will update the existing row that conflicts with the row proposed for insertion as its alternative action.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert#upserts-and-conflicts}
   *
   * @param config The `target`, `set` and `where` clauses.
   *
   * @example
   * ```ts
   * // Update the row if there's a conflict
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoUpdate({
   *     target: cars.id,
   *     set: { brand: 'Porsche' }
   *   });
   *
   * // Upsert with 'where' clause
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoUpdate({
   *     target: cars.id,
   *     set: { brand: 'newBMW' },
   *     targetWhere: sql`${cars.createdAt} > '2023-01-01'::date`,
   *   });
   * ```
   */
  onConflictDoUpdate(config) {
    if (config.where && (config.targetWhere || config.setWhere)) {
      throw new Error(
        'You cannot use both "where" and "targetWhere"/"setWhere" at the same time - "where" is deprecated, use "targetWhere" or "setWhere" instead.'
      );
    }
    const whereSql = config.where ? sql` where ${config.where}` : void 0;
    const targetWhereSql = config.targetWhere ? sql` where ${config.targetWhere}` : void 0;
    const setWhereSql = config.setWhere ? sql` where ${config.setWhere}` : void 0;
    const setSql = this.dialect.buildUpdateSet(this.config.table, mapUpdateSet(this.config.table, config.set));
    let targetColumn = "";
    targetColumn = Array.isArray(config.target) ? config.target.map((it) => this.dialect.escapeName(this.dialect.casing.getColumnCasing(it))).join(",") : this.dialect.escapeName(this.dialect.casing.getColumnCasing(config.target));
    this.config.onConflict = sql`(${sql.raw(targetColumn)})${targetWhereSql} do update set ${setSql}${whereSql}${setWhereSql}`;
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildInsertQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      return this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), this.config.returning, name, true, void 0, {
        type: "insert",
        tables: extractUsedTable(this.config.table)
      }, this.cacheConfig);
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
  /** @internal */
  getSelectedFields() {
    return this.config.returningFields ? new Proxy(
      this.config.returningFields,
      new SelectionProxyHandler({
        alias: getTableName(this.config.table),
        sqlAliasedBehavior: "alias",
        sqlBehavior: "error"
      })
    ) : void 0;
  }
  $dynamic() {
    return this;
  }
};
var PgRefreshMaterializedView = class extends QueryPromise {
  constructor(view, session, dialect) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { view };
  }
  static [entityKind] = "PgRefreshMaterializedView";
  config;
  concurrently() {
    if (this.config.withNoData !== void 0) {
      throw new Error("Cannot use concurrently and withNoData together");
    }
    this.config.concurrently = true;
    return this;
  }
  withNoData() {
    if (this.config.concurrently !== void 0) {
      throw new Error("Cannot use concurrently and withNoData together");
    }
    this.config.withNoData = true;
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildRefreshMaterializedViewQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      return this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), void 0, name, true);
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
};
var PgUpdateBuilder = class {
  constructor(table, session, dialect, withList) {
    this.table = table;
    this.session = session;
    this.dialect = dialect;
    this.withList = withList;
  }
  static [entityKind] = "PgUpdateBuilder";
  authToken;
  setToken(token) {
    this.authToken = token;
    return this;
  }
  set(values) {
    return new PgUpdateBase(
      this.table,
      mapUpdateSet(this.table, values),
      this.session,
      this.dialect,
      this.withList
    ).setToken(this.authToken);
  }
};
var PgUpdateBase = class extends QueryPromise {
  constructor(table, set, session, dialect, withList) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { set, table, withList, joins: [] };
    this.tableName = getTableLikeName(table);
    this.joinsNotNullableMap = typeof this.tableName === "string" ? { [this.tableName]: true } : {};
  }
  static [entityKind] = "PgUpdate";
  config;
  tableName;
  joinsNotNullableMap;
  cacheConfig;
  from(source) {
    const src = source;
    const tableName = getTableLikeName(src);
    if (typeof tableName === "string") {
      this.joinsNotNullableMap[tableName] = true;
    }
    this.config.from = src;
    return this;
  }
  getTableLikeFields(table) {
    if (is(table, PgTable)) {
      return table[Table.Symbol.Columns];
    } else if (is(table, Subquery)) {
      return table._.selectedFields;
    }
    return table[ViewBaseConfig].selectedFields;
  }
  createJoin(joinType) {
    return (table, on) => {
      const tableName = getTableLikeName(table);
      if (typeof tableName === "string" && this.config.joins.some((join) => join.alias === tableName)) {
        throw new Error(`Alias "${tableName}" is already used in this query`);
      }
      if (typeof on === "function") {
        const from = this.config.from && !is(this.config.from, SQL) ? this.getTableLikeFields(this.config.from) : void 0;
        on = on(
          new Proxy(
            this.config.table[Table.Symbol.Columns],
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          ),
          from && new Proxy(
            from,
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          )
        );
      }
      this.config.joins.push({ on, table, joinType, alias: tableName });
      if (typeof tableName === "string") {
        switch (joinType) {
          case "left": {
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
          case "right": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "inner": {
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "full": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
        }
      }
      return this;
    };
  }
  leftJoin = this.createJoin("left");
  rightJoin = this.createJoin("right");
  innerJoin = this.createJoin("inner");
  fullJoin = this.createJoin("full");
  /**
   * Adds a 'where' clause to the query.
   *
   * Calling this method will update only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/update}
   *
   * @param where the 'where' clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be updated.
   *
   * ```ts
   * // Update all cars with green color
   * await db.update(cars).set({ color: 'red' })
   *   .where(eq(cars.color, 'green'));
   * // or
   * await db.update(cars).set({ color: 'red' })
   *   .where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Update all BMW cars with a green color
   * await db.update(cars).set({ color: 'red' })
   *   .where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Update all cars with the green or blue color
   * await db.update(cars).set({ color: 'red' })
   *   .where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    this.config.where = where;
    return this;
  }
  returning(fields) {
    if (!fields) {
      fields = Object.assign({}, this.config.table[Table.Symbol.Columns]);
      if (this.config.from) {
        const tableName = getTableLikeName(this.config.from);
        if (typeof tableName === "string" && this.config.from && !is(this.config.from, SQL)) {
          const fromFields = this.getTableLikeFields(this.config.from);
          fields[tableName] = fromFields;
        }
        for (const join of this.config.joins) {
          const tableName2 = getTableLikeName(join.table);
          if (typeof tableName2 === "string" && !is(join.table, SQL)) {
            const fromFields = this.getTableLikeFields(join.table);
            fields[tableName2] = fromFields;
          }
        }
      }
    }
    this.config.returningFields = fields;
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildUpdateQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    const query = this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), this.config.returning, name, true, void 0, {
      type: "insert",
      tables: extractUsedTable(this.config.table)
    }, this.cacheConfig);
    query.joinsNotNullableMap = this.joinsNotNullableMap;
    return query;
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return this._prepare().execute(placeholderValues, this.authToken);
  };
  /** @internal */
  getSelectedFields() {
    return this.config.returningFields ? new Proxy(
      this.config.returningFields,
      new SelectionProxyHandler({
        alias: getTableName(this.config.table),
        sqlAliasedBehavior: "alias",
        sqlBehavior: "error"
      })
    ) : void 0;
  }
  $dynamic() {
    return this;
  }
};
var PgCountBuilder = class _PgCountBuilder extends SQL {
  constructor(params) {
    super(_PgCountBuilder.buildEmbeddedCount(params.source, params.filters).queryChunks);
    this.params = params;
    this.mapWith(Number);
    this.session = params.session;
    this.sql = _PgCountBuilder.buildCount(
      params.source,
      params.filters
    );
  }
  sql;
  token;
  static [entityKind] = "PgCountBuilder";
  [Symbol.toStringTag] = "PgCountBuilder";
  session;
  static buildEmbeddedCount(source, filters) {
    return sql`(select count(*) from ${source}${sql.raw(" where ").if(filters)}${filters})`;
  }
  static buildCount(source, filters) {
    return sql`select count(*) as count from ${source}${sql.raw(" where ").if(filters)}${filters};`;
  }
  /** @intrnal */
  setToken(token) {
    this.token = token;
    return this;
  }
  then(onfulfilled, onrejected) {
    return Promise.resolve(this.session.count(this.sql, this.token)).then(
      onfulfilled,
      onrejected
    );
  }
  catch(onRejected) {
    return this.then(void 0, onRejected);
  }
  finally(onFinally) {
    return this.then(
      (value) => {
        onFinally?.();
        return value;
      },
      (reason) => {
        onFinally?.();
        throw reason;
      }
    );
  }
};
var RelationalQueryBuilder = class {
  constructor(fullSchema, schema, tableNamesMap, table, tableConfig, dialect, session) {
    this.fullSchema = fullSchema;
    this.schema = schema;
    this.tableNamesMap = tableNamesMap;
    this.table = table;
    this.tableConfig = tableConfig;
    this.dialect = dialect;
    this.session = session;
  }
  static [entityKind] = "PgRelationalQueryBuilder";
  findMany(config) {
    return new PgRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config ? config : {},
      "many"
    );
  }
  findFirst(config) {
    return new PgRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config ? { ...config, limit: 1 } : { limit: 1 },
      "first"
    );
  }
};
var PgRelationalQuery = class extends QueryPromise {
  constructor(fullSchema, schema, tableNamesMap, table, tableConfig, dialect, session, config, mode) {
    super();
    this.fullSchema = fullSchema;
    this.schema = schema;
    this.tableNamesMap = tableNamesMap;
    this.table = table;
    this.tableConfig = tableConfig;
    this.dialect = dialect;
    this.session = session;
    this.config = config;
    this.mode = mode;
  }
  static [entityKind] = "PgRelationalQuery";
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      const { query, builtQuery } = this._toSQL();
      return this.session.prepareQuery(
        builtQuery,
        void 0,
        name,
        true,
        (rawRows, mapColumnValue) => {
          const rows = rawRows.map(
            (row) => mapRelationalRow(this.schema, this.tableConfig, row, query.selection, mapColumnValue)
          );
          if (this.mode === "first") {
            return rows[0];
          }
          return rows;
        }
      );
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  _getQuery() {
    return this.dialect.buildRelationalQueryWithoutPK({
      fullSchema: this.fullSchema,
      schema: this.schema,
      tableNamesMap: this.tableNamesMap,
      table: this.table,
      tableConfig: this.tableConfig,
      queryConfig: this.config,
      tableAlias: this.tableConfig.tsName
    });
  }
  /** @internal */
  getSQL() {
    return this._getQuery().sql;
  }
  _toSQL() {
    const query = this._getQuery();
    const builtQuery = this.dialect.sqlToQuery(query.sql);
    return { query, builtQuery };
  }
  toSQL() {
    return this._toSQL().builtQuery;
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute() {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(void 0, this.authToken);
    });
  }
};
var PgRaw = class extends QueryPromise {
  constructor(execute, sql2, query, mapBatchResult) {
    super();
    this.execute = execute;
    this.sql = sql2;
    this.query = query;
    this.mapBatchResult = mapBatchResult;
  }
  static [entityKind] = "PgRaw";
  /** @internal */
  getSQL() {
    return this.sql;
  }
  getQuery() {
    return this.query;
  }
  mapResult(result, isFromBatch) {
    return isFromBatch ? this.mapBatchResult(result) : result;
  }
  _prepare() {
    return this;
  }
  /** @internal */
  isResponseInArrayMode() {
    return false;
  }
};
var PgDatabase = class {
  constructor(dialect, session, schema) {
    this.dialect = dialect;
    this.session = session;
    this._ = schema ? {
      schema: schema.schema,
      fullSchema: schema.fullSchema,
      tableNamesMap: schema.tableNamesMap,
      session
    } : {
      schema: void 0,
      fullSchema: {},
      tableNamesMap: {},
      session
    };
    this.query = {};
    if (this._.schema) {
      for (const [tableName, columns] of Object.entries(this._.schema)) {
        this.query[tableName] = new RelationalQueryBuilder(
          schema.fullSchema,
          this._.schema,
          this._.tableNamesMap,
          schema.fullSchema[tableName],
          columns,
          dialect,
          session
        );
      }
    }
    this.$cache = { invalidate: async (_params) => {
    } };
  }
  static [entityKind] = "PgDatabase";
  query;
  /**
   * Creates a subquery that defines a temporary named result set as a CTE.
   *
   * It is useful for breaking down complex queries into simpler parts and for reusing the result set in subsequent parts of the query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#with-clause}
   *
   * @param alias The alias for the subquery.
   *
   * Failure to provide an alias will result in a DrizzleTypeError, preventing the subquery from being referenced in other queries.
   *
   * @example
   *
   * ```ts
   * // Create a subquery with alias 'sq' and use it in the select query
   * const sq = db.$with('sq').as(db.select().from(users).where(eq(users.id, 42)));
   *
   * const result = await db.with(sq).select().from(sq);
   * ```
   *
   * To select arbitrary SQL values as fields in a CTE and reference them in other CTEs or in the main query, you need to add aliases to them:
   *
   * ```ts
   * // Select an arbitrary SQL value as a field in a CTE and reference it in the main query
   * const sq = db.$with('sq').as(db.select({
   *   name: sql<string>`upper(${users.name})`.as('name'),
   * })
   * .from(users));
   *
   * const result = await db.with(sq).select({ name: sq.name }).from(sq);
   * ```
   */
  $with = (alias, selection) => {
    const self = this;
    const as = (qb) => {
      if (typeof qb === "function") {
        qb = qb(new QueryBuilder(self.dialect));
      }
      return new Proxy(
        new WithSubquery(
          qb.getSQL(),
          selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}),
          alias,
          true
        ),
        new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
      );
    };
    return { as };
  };
  $count(source, filters) {
    return new PgCountBuilder({ source, filters, session: this.session });
  }
  $cache;
  /**
   * Incorporates a previously defined CTE (using `$with`) into the main query.
   *
   * This method allows the main query to reference a temporary named result set.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#with-clause}
   *
   * @param queries The CTEs to incorporate into the main query.
   *
   * @example
   *
   * ```ts
   * // Define a subquery 'sq' as a CTE using $with
   * const sq = db.$with('sq').as(db.select().from(users).where(eq(users.id, 42)));
   *
   * // Incorporate the CTE 'sq' into the main query and select from it
   * const result = await db.with(sq).select().from(sq);
   * ```
   */
  with(...queries) {
    const self = this;
    function select(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries
      });
    }
    function selectDistinct(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries,
        distinct: true
      });
    }
    function selectDistinctOn(on, fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries,
        distinct: { on }
      });
    }
    function update(table) {
      return new PgUpdateBuilder(table, self.session, self.dialect, queries);
    }
    function insert(table) {
      return new PgInsertBuilder(table, self.session, self.dialect, queries);
    }
    function delete_(table) {
      return new PgDeleteBase(table, self.session, self.dialect, queries);
    }
    return { select, selectDistinct, selectDistinctOn, update, insert, delete: delete_ };
  }
  select(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: this.session,
      dialect: this.dialect
    });
  }
  selectDistinct(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: this.session,
      dialect: this.dialect,
      distinct: true
    });
  }
  selectDistinctOn(on, fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: this.session,
      dialect: this.dialect,
      distinct: { on }
    });
  }
  /**
   * Creates an update query.
   *
   * Calling this method without `.where()` clause will update all rows in a table. The `.where()` clause specifies which rows should be updated.
   *
   * Use `.set()` method to specify which values to update.
   *
   * See docs: {@link https://orm.drizzle.team/docs/update}
   *
   * @param table The table to update.
   *
   * @example
   *
   * ```ts
   * // Update all rows in the 'cars' table
   * await db.update(cars).set({ color: 'red' });
   *
   * // Update rows with filters and conditions
   * await db.update(cars).set({ color: 'red' }).where(eq(cars.brand, 'BMW'));
   *
   * // Update with returning clause
   * const updatedCar: Car[] = await db.update(cars)
   *   .set({ color: 'red' })
   *   .where(eq(cars.id, 1))
   *   .returning();
   * ```
   */
  update(table) {
    return new PgUpdateBuilder(table, this.session, this.dialect);
  }
  /**
   * Creates an insert query.
   *
   * Calling this method will create new rows in a table. Use `.values()` method to specify which values to insert.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert}
   *
   * @param table The table to insert into.
   *
   * @example
   *
   * ```ts
   * // Insert one row
   * await db.insert(cars).values({ brand: 'BMW' });
   *
   * // Insert multiple rows
   * await db.insert(cars).values([{ brand: 'BMW' }, { brand: 'Porsche' }]);
   *
   * // Insert with returning clause
   * const insertedCar: Car[] = await db.insert(cars)
   *   .values({ brand: 'BMW' })
   *   .returning();
   * ```
   */
  insert(table) {
    return new PgInsertBuilder(table, this.session, this.dialect);
  }
  /**
   * Creates a delete query.
   *
   * Calling this method without `.where()` clause will delete all rows in a table. The `.where()` clause specifies which rows should be deleted.
   *
   * See docs: {@link https://orm.drizzle.team/docs/delete}
   *
   * @param table The table to delete from.
   *
   * @example
   *
   * ```ts
   * // Delete all rows in the 'cars' table
   * await db.delete(cars);
   *
   * // Delete rows with filters and conditions
   * await db.delete(cars).where(eq(cars.color, 'green'));
   *
   * // Delete with returning clause
   * const deletedCar: Car[] = await db.delete(cars)
   *   .where(eq(cars.id, 1))
   *   .returning();
   * ```
   */
  delete(table) {
    return new PgDeleteBase(table, this.session, this.dialect);
  }
  refreshMaterializedView(view) {
    return new PgRefreshMaterializedView(view, this.session, this.dialect);
  }
  authToken;
  execute(query) {
    const sequel = typeof query === "string" ? sql.raw(query) : query.getSQL();
    const builtQuery = this.dialect.sqlToQuery(sequel);
    const prepared = this.session.prepareQuery(
      builtQuery,
      void 0,
      void 0,
      false
    );
    return new PgRaw(
      () => prepared.execute(void 0, this.authToken),
      sequel,
      builtQuery,
      (result) => prepared.mapResult(result, true)
    );
  }
  transaction(transaction, config) {
    return this.session.transaction(transaction, config);
  }
};
var Cache = class {
  static [entityKind] = "Cache";
};
var NoopCache = class extends Cache {
  strategy() {
    return "all";
  }
  static [entityKind] = "NoopCache";
  async get(_key) {
    return void 0;
  }
  async put(_hashedQuery, _response, _tables, _config) {
  }
  async onMutate(_params) {
  }
};
async function hashQuery(sql2, params) {
  const dataToHash = `${sql2}-${JSON.stringify(params)}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(dataToHash);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = [...new Uint8Array(hashBuffer)];
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return hashHex;
}
var PgPreparedQuery = class {
  constructor(query, cache, queryMetadata, cacheConfig) {
    this.query = query;
    this.cache = cache;
    this.queryMetadata = queryMetadata;
    this.cacheConfig = cacheConfig;
    if (cache && cache.strategy() === "all" && cacheConfig === void 0) {
      this.cacheConfig = { enable: true, autoInvalidate: true };
    }
    if (!this.cacheConfig?.enable) {
      this.cacheConfig = void 0;
    }
  }
  authToken;
  getQuery() {
    return this.query;
  }
  mapResult(response, _isFromBatch) {
    return response;
  }
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  static [entityKind] = "PgPreparedQuery";
  /** @internal */
  joinsNotNullableMap;
  /** @internal */
  async queryWithCache(queryString, params, query) {
    if (this.cache === void 0 || is(this.cache, NoopCache) || this.queryMetadata === void 0) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (this.cacheConfig && !this.cacheConfig.enable) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if ((this.queryMetadata.type === "insert" || this.queryMetadata.type === "update" || this.queryMetadata.type === "delete") && this.queryMetadata.tables.length > 0) {
      try {
        const [res] = await Promise.all([
          query(),
          this.cache.onMutate({ tables: this.queryMetadata.tables })
        ]);
        return res;
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (!this.cacheConfig) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (this.queryMetadata.type === "select") {
      const fromCache = await this.cache.get(
        this.cacheConfig.tag ?? await hashQuery(queryString, params),
        this.queryMetadata.tables,
        this.cacheConfig.tag !== void 0,
        this.cacheConfig.autoInvalidate
      );
      if (fromCache === void 0) {
        let result;
        try {
          result = await query();
        } catch (e) {
          throw new DrizzleQueryError(queryString, params, e);
        }
        await this.cache.put(
          this.cacheConfig.tag ?? await hashQuery(queryString, params),
          result,
          // make sure we send tables that were used in a query only if user wants to invalidate it on each write
          this.cacheConfig.autoInvalidate ? this.queryMetadata.tables : [],
          this.cacheConfig.tag !== void 0,
          this.cacheConfig.config
        );
        return result;
      }
      return fromCache;
    }
    try {
      return await query();
    } catch (e) {
      throw new DrizzleQueryError(queryString, params, e);
    }
  }
};
var PgSession = class {
  constructor(dialect) {
    this.dialect = dialect;
  }
  static [entityKind] = "PgSession";
  /** @internal */
  execute(query, token) {
    return tracer.startActiveSpan("drizzle.operation", () => {
      const prepared = tracer.startActiveSpan("drizzle.prepareQuery", () => {
        return this.prepareQuery(
          this.dialect.sqlToQuery(query),
          void 0,
          void 0,
          false
        );
      });
      return prepared.setToken(token).execute(void 0, token);
    });
  }
  all(query) {
    return this.prepareQuery(
      this.dialect.sqlToQuery(query),
      void 0,
      void 0,
      false
    ).all();
  }
  /** @internal */
  async count(sql2, token) {
    const res = await this.execute(sql2, token);
    return Number(
      res[0]["count"]
    );
  }
};
var PgTransaction = class extends PgDatabase {
  constructor(dialect, session, schema, nestedIndex = 0) {
    super(dialect, session, schema);
    this.schema = schema;
    this.nestedIndex = nestedIndex;
  }
  static [entityKind] = "PgTransaction";
  rollback() {
    throw new TransactionRollbackError();
  }
  /** @internal */
  getTransactionConfigSQL(config) {
    const chunks = [];
    if (config.isolationLevel) {
      chunks.push(`isolation level ${config.isolationLevel}`);
    }
    if (config.accessMode) {
      chunks.push(config.accessMode);
    }
    if (typeof config.deferrable === "boolean") {
      chunks.push(config.deferrable ? "deferrable" : "not deferrable");
    }
    return sql.raw(chunks.join(" "));
  }
  setTransaction(config) {
    return this.session.execute(sql`set transaction ${this.getTransactionConfigSQL(config)}`);
  }
};
var ConsoleLogWriter = class {
  static [entityKind] = "ConsoleLogWriter";
  write(message) {
    console.log(message);
  }
};
var DefaultLogger = class {
  static [entityKind] = "DefaultLogger";
  writer;
  constructor(config) {
    this.writer = config?.writer ?? new ConsoleLogWriter();
  }
  logQuery(query, params) {
    const stringifiedParams = params.map((p) => {
      try {
        return JSON.stringify(p);
      } catch {
        return String(p);
      }
    });
    const paramsStr = stringifiedParams.length ? ` -- params: [${stringifiedParams.join(", ")}]` : "";
    this.writer.write(`Query: ${query}${paramsStr}`);
  }
};
var NoopLogger = class {
  static [entityKind] = "NoopLogger";
  logQuery() {
  }
};
var systemRoleEnum = pgEnum("system_role", ["admin", "member"]);
var projectRoleEnum = pgEnum("project_role", ["owner", "editor", "viewer"]);
var projectStatusEnum = pgEnum("project_status", ["active", "archived"]);
var ideaStatusEnum = pgEnum("idea_status", ["new", "clarifying", "waiting_answer", "adopted", "rejected"]);
var requirementStatusEnum = pgEnum("requirement_status", [
  "draft",
  "pending_review",
  "in_progress",
  "pending_acceptance",
  "done",
  "archived"
]);
var moduleStatusEnum = pgEnum("module_status", ["planned", "in_progress", "done", "archived"]);
var taskStatusEnum = pgEnum("task_status", ["todo", "in_progress", "pending_acceptance", "done", "blocked"]);
var jobStatusEnum = pgEnum("job_status", ["queued", "running", "succeeded", "failed", "canceled"]);
var createdAt = () => timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow();
var updatedAt = () => timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow();
var users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: systemRoleEnum("role").notNull().default("member"),
  disabled: boolean("disabled").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true, mode: "date" })
});
var invites = pgTable(
  "invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: varchar("code", { length: 64 }).notNull().unique(),
    note: varchar("note", { length: 200 }).notNull().default(""),
    createdBy: uuid("created_by").notNull().references(() => users.id),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    usedBy: uuid("used_by").references(() => users.id),
    usedAt: timestamp("used_at", { withTimezone: true, mode: "date" }),
    revokedAt: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
    createdAt: createdAt()
  },
  (table) => [index("invites_created_by_idx").on(table.createdBy)]
);
var sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    createdAt: createdAt()
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);
var projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    description: text("description").notNull().default(""),
    ownerId: uuid("owner_id").notNull().references(() => users.id),
    status: projectStatusEnum("status").notNull().default("active"),
    techStack: jsonb("tech_stack").$type().notNull().default({}),
    giteeUrl: text("gitee_url"),
    // 阶段 2A：项目创建向导字段、选中的技术方案与项目空间准备状态。
    ideaSummary: text("idea_summary"),
    targetAudience: text("target_audience"),
    productType: text("product_type").$type(),
    cycle: text("cycle").$type(),
    teamSize: text("team_size").$type(),
    techPlan: jsonb("tech_plan").$type(),
    repoStatus: text("repo_status").$type().notNull().default("pending"),
    repoError: text("repo_error"),
    giteeProgramId: text("gitee_program_id"),
    repos: jsonb("repos").$type().notNull().default([]),
    provisionedAt: timestamp("provisioned_at", { withTimezone: true, mode: "date" }),
    // 阶段 5A-1：自动推进运行状态与等待现场（waiting_* 为逻辑引用，避免循环外键）。
    runState: varchar("run_state", { length: 20 }).$type().notNull().default("planning"),
    autoPaused: boolean("auto_paused").notNull().default(false),
    waitingModuleId: uuid("waiting_module_id"),
    waitingTaskId: uuid("waiting_task_id"),
    runError: text("run_error"),
    runUpdatedAt: timestamp("run_updated_at", { withTimezone: true, mode: "date" }),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [
    index("projects_owner_id_idx").on(table.ownerId),
    index("projects_repo_status_idx").on(table.repoStatus)
  ]
);
var projectMembers = pgTable(
  "project_members",
  {
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: projectRoleEnum("role").notNull(),
    createdAt: createdAt()
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.userId] }),
    index("project_members_user_id_idx").on(table.userId)
  ]
);
var ideas = pgTable(
  "ideas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").notNull().references(() => users.id),
    rawText: text("raw_text").notNull(),
    questions: jsonb("questions").$type().notNull().default([]),
    answers: jsonb("answers").$type().notNull().default([]),
    status: ideaStatusEnum("status").notNull().default("new"),
    // 与 requirements.source_idea_id 形成逻辑关联；为避免循环外键，迁移中通过 ALTER 补上外键。
    requirementId: uuid("requirement_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [
    index("ideas_project_id_idx").on(table.projectId),
    index("ideas_author_id_idx").on(table.authorId)
  ]
);
var requirements = pgTable(
  "requirements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull().default(""),
    status: requirementStatusEnum("status").notNull().default("draft"),
    // 1 = 高，2 = 中，3 = 低
    priority: integer("priority").notNull().default(2),
    // 阶段 5A-1：需求队列顺序与最近一次退回反馈。
    queueOrder: integer("queue_order").notNull().default(0),
    reviewFeedback: text("review_feedback"),
    sourceIdeaId: uuid("source_idea_id").references(() => ideas.id, { onDelete: "set null" }),
    createdBy: uuid("created_by").notNull().references(() => users.id),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [
    index("requirements_project_id_idx").on(table.projectId),
    index("requirements_source_idea_id_idx").on(table.sourceIdeaId)
  ]
);
var modules = pgTable(
  "modules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requirementId: uuid("requirement_id").notNull().references(() => requirements.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    goal: text("goal").notNull().default(""),
    scope: text("scope").notNull().default(""),
    status: moduleStatusEnum("status").notNull().default("planned"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [index("modules_requirement_id_idx").on(table.requirementId)]
);
var tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    moduleId: uuid("module_id").notNull().references(() => modules.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    acceptance: text("acceptance").notNull().default(""),
    status: taskStatusEnum("status").notNull().default("todo"),
    assigneeId: uuid("assignee_id").references(() => users.id, { onDelete: "set null" }),
    branchName: varchar("branch_name", { length: 200 }),
    prUrl: text("pr_url"),
    resultSummary: text("result_summary"),
    // 阶段 5A-1：退回重做反馈（编排器入队时放进 job payload feedback）。
    reviewFeedback: text("review_feedback"),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [
    index("tasks_module_id_idx").on(table.moduleId),
    index("tasks_assignee_id_idx").on(table.assigneeId),
    index("tasks_status_idx").on(table.status)
  ]
);
var jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
    type: varchar("type", { length: 60 }).notNull(),
    payload: jsonb("payload").$type().notNull().default({}),
    status: jobStatusEnum("status").notNull().default("queued"),
    claimedBy: varchar("claimed_by", { length: 120 }),
    leaseExpiresAt: timestamp("lease_expires_at", { withTimezone: true, mode: "date" }),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    error: text("error"),
    // 阶段 4A：临时失败重排后的下次可认领时间（退避）；null 表示立即可认领。
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true, mode: "date" }),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [
    index("jobs_status_created_at_idx").on(table.status, table.createdAt),
    index("jobs_project_id_idx").on(table.projectId),
    index("jobs_task_id_idx").on(table.taskId)
  ]
);
var jobRuns = pgTable(
  "job_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    workerId: varchar("worker_id", { length: 120 }).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true, mode: "date" }),
    exitCode: integer("exit_code"),
    logPath: text("log_path"),
    // 阶段 4A：本次运行的结果摘要（变更说明、测试报告、PR 列表、日志片段等，已脱敏）。
    result: jsonb("result").$type()
  },
  (table) => [index("job_runs_job_id_idx").on(table.jobId)]
);
var modelChannels = pgTable(
  "model_channels",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    provider: varchar("provider", { length: 40 }).notNull().default("openai_compatible"),
    preset: varchar("preset", { length: 40 }),
    baseUrl: text("base_url").notNull(),
    apiKeyEncrypted: text("api_key_encrypted"),
    apiKeyMask: varchar("api_key_mask", { length: 32 }),
    defaultModel: varchar("default_model", { length: 160 }).notNull(),
    models: jsonb("models").$type().notNull().default([]),
    capabilities: jsonb("capabilities").$type().notNull().default(["chat", "coding"]),
    supportsTools: boolean("supports_tools").notNull().default(true),
    enabled: boolean("enabled").notNull().default(true),
    timeoutMs: integer("timeout_ms"),
    ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "cascade" }),
    requestable: boolean("requestable").notNull().default(true),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [
    uniqueIndex("model_channels_system_name_unique").on(table.name).where(sql`${table.ownerUserId} IS NULL`),
    uniqueIndex("model_channels_owner_name_unique").on(table.ownerUserId, table.name).where(sql`${table.ownerUserId} IS NOT NULL`),
    index("model_channels_owner_user_id_idx").on(table.ownerUserId)
  ]
);
var modelBindings = pgTable(
  "model_bindings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scope: varchar("scope", { length: 20 }).notNull(),
    scopeId: varchar("scope_id", { length: 80 }).notNull(),
    kind: varchar("kind", { length: 20 }).notNull(),
    channelId: uuid("channel_id").references(() => modelChannels.id, { onDelete: "set null" }),
    model: varchar("model", { length: 160 }),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    updatedAt: updatedAt()
  },
  (table) => [
    uniqueIndex("model_bindings_scope_kind_unique").on(table.scope, table.scopeId, table.kind),
    index("model_bindings_channel_id_idx").on(table.channelId)
  ]
);
var modelAccessRequests = pgTable(
  "model_access_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    channelId: uuid("channel_id").notNull().references(() => modelChannels.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    note: text("note").notNull().default(""),
    decisionNote: text("decision_note").notNull().default(""),
    requestedAt: timestamp("requested_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true, mode: "date" }),
    updatedAt: updatedAt()
  },
  (table) => [
    uniqueIndex("model_access_requests_user_channel_unique").on(table.userId, table.channelId),
    index("model_access_requests_status_idx").on(table.status),
    index("model_access_requests_channel_id_idx").on(table.channelId),
    index("model_access_requests_user_id_idx").on(table.userId)
  ]
);
var appSettings = pgTable("app_settings", {
  key: varchar("key", { length: 120 }).primaryKey(),
  value: jsonb("value").$type().notNull().default({}),
  updatedAt: updatedAt()
});
var auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 60 }).notNull(),
    entityId: varchar("entity_id", { length: 80 }),
    detail: jsonb("detail").$type().notNull().default({}),
    createdAt: createdAt()
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_actor_id_idx").on(table.actorId),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId)
  ]
);
var settings = pgTable(
  "settings",
  {
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    key: varchar("key", { length: 120 }).notNull(),
    value: jsonb("value").$type().notNull().default({}),
    updatedAt: updatedAt()
  },
  (table) => [primaryKey({ columns: [table.projectId, table.key] })]
);
var projectReviewers = pgTable(
  "project_reviewers",
  {
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    addedBy: uuid("added_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt()
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.userId] }),
    index("project_reviewers_user_id_idx").on(table.userId)
  ]
);
var comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    entityType: varchar("entity_type", { length: 20 }).notNull(),
    entityId: uuid("entity_id").notNull(),
    authorId: uuid("author_id").notNull().references(() => users.id),
    body: text("body").notNull(),
    mentions: jsonb("mentions").$type().notNull().default([]),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" })
  },
  (table) => [
    index("comments_project_entity_created_idx").on(
      table.projectId,
      table.entityType,
      table.entityId,
      table.createdAt
    ),
    index("comments_author_id_idx").on(table.authorId)
  ]
);
var notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 40 }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull().default(""),
    link: jsonb("link").$type().notNull().default({}),
    readAt: timestamp("read_at", { withTimezone: true, mode: "date" }),
    createdAt: createdAt()
  },
  (table) => [
    index("notifications_user_read_created_idx").on(table.userId, table.readAt, table.createdAt),
    index("notifications_project_id_idx").on(table.projectId)
  ]
);
var ideaTriages = pgTable(
  "idea_triages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    ideaId: uuid("idea_id").notNull().references(() => ideas.id, { onDelete: "cascade" }),
    requirementId: uuid("requirement_id").references(() => requirements.id, { onDelete: "set null" }),
    classification: varchar("classification", { length: 20 }).notNull(),
    reason: text("reason").notNull().default(""),
    suggestion: text("suggestion").notNull().default(""),
    conflicts: jsonb("conflicts").$type().notNull().default([]),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    decision: varchar("decision", { length: 30 }),
    decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true, mode: "date" }),
    note: text("note"),
    createdAt: createdAt(),
    updatedAt: updatedAt()
  },
  (table) => [
    index("idea_triages_project_id_idx").on(table.projectId),
    index("idea_triages_status_idx").on(table.status),
    index("idea_triages_idea_id_idx").on(table.ideaId),
    uniqueIndex("idea_triages_requirement_id_unique").on(table.requirementId)
  ]
);
var { Pool: Pool2, types: types2 } = esm_default;
var NodePgPreparedQuery = class extends PgPreparedQuery {
  constructor(client, queryString, params, logger, cache, queryMetadata, cacheConfig, fields, name, _isResponseInArrayMode, customResultMapper) {
    super({ sql: queryString, params }, cache, queryMetadata, cacheConfig);
    this.client = client;
    this.queryString = queryString;
    this.params = params;
    this.logger = logger;
    this.fields = fields;
    this._isResponseInArrayMode = _isResponseInArrayMode;
    this.customResultMapper = customResultMapper;
    this.rawQueryConfig = {
      name,
      text: queryString,
      types: {
        // @ts-ignore
        getTypeParser: (typeId, format) => {
          if (typeId === types2.builtins.TIMESTAMPTZ) {
            return (val) => val;
          }
          if (typeId === types2.builtins.TIMESTAMP) {
            return (val) => val;
          }
          if (typeId === types2.builtins.DATE) {
            return (val) => val;
          }
          if (typeId === types2.builtins.INTERVAL) {
            return (val) => val;
          }
          if (typeId === 1231) {
            return (val) => val;
          }
          if (typeId === 1115) {
            return (val) => val;
          }
          if (typeId === 1185) {
            return (val) => val;
          }
          if (typeId === 1187) {
            return (val) => val;
          }
          if (typeId === 1182) {
            return (val) => val;
          }
          return types2.getTypeParser(typeId, format);
        }
      }
    };
    this.queryConfig = {
      name,
      text: queryString,
      rowMode: "array",
      types: {
        // @ts-ignore
        getTypeParser: (typeId, format) => {
          if (typeId === types2.builtins.TIMESTAMPTZ) {
            return (val) => val;
          }
          if (typeId === types2.builtins.TIMESTAMP) {
            return (val) => val;
          }
          if (typeId === types2.builtins.DATE) {
            return (val) => val;
          }
          if (typeId === types2.builtins.INTERVAL) {
            return (val) => val;
          }
          if (typeId === 1231) {
            return (val) => val;
          }
          if (typeId === 1115) {
            return (val) => val;
          }
          if (typeId === 1185) {
            return (val) => val;
          }
          if (typeId === 1187) {
            return (val) => val;
          }
          if (typeId === 1182) {
            return (val) => val;
          }
          return types2.getTypeParser(typeId, format);
        }
      }
    };
  }
  static [entityKind] = "NodePgPreparedQuery";
  rawQueryConfig;
  queryConfig;
  async execute(placeholderValues = {}) {
    return tracer.startActiveSpan("drizzle.execute", async () => {
      const params = fillPlaceholders(this.params, placeholderValues);
      this.logger.logQuery(this.rawQueryConfig.text, params);
      const { fields, rawQueryConfig: rawQuery, client, queryConfig: query, joinsNotNullableMap, customResultMapper } = this;
      if (!fields && !customResultMapper) {
        return tracer.startActiveSpan("drizzle.driver.execute", async (span) => {
          span?.setAttributes({
            "drizzle.query.name": rawQuery.name,
            "drizzle.query.text": rawQuery.text,
            "drizzle.query.params": JSON.stringify(params)
          });
          return this.queryWithCache(rawQuery.text, params, async () => {
            return await client.query(rawQuery, params);
          });
        });
      }
      const result = await tracer.startActiveSpan("drizzle.driver.execute", (span) => {
        span?.setAttributes({
          "drizzle.query.name": query.name,
          "drizzle.query.text": query.text,
          "drizzle.query.params": JSON.stringify(params)
        });
        return this.queryWithCache(query.text, params, async () => {
          return await client.query(query, params);
        });
      });
      return tracer.startActiveSpan("drizzle.mapResponse", () => {
        return customResultMapper ? customResultMapper(result.rows) : result.rows.map((row) => mapResultRow(fields, row, joinsNotNullableMap));
      });
    });
  }
  all(placeholderValues = {}) {
    return tracer.startActiveSpan("drizzle.execute", () => {
      const params = fillPlaceholders(this.params, placeholderValues);
      this.logger.logQuery(this.rawQueryConfig.text, params);
      return tracer.startActiveSpan("drizzle.driver.execute", (span) => {
        span?.setAttributes({
          "drizzle.query.name": this.rawQueryConfig.name,
          "drizzle.query.text": this.rawQueryConfig.text,
          "drizzle.query.params": JSON.stringify(params)
        });
        return this.queryWithCache(this.rawQueryConfig.text, params, async () => {
          return this.client.query(this.rawQueryConfig, params);
        }).then((result) => result.rows);
      });
    });
  }
  /** @internal */
  isResponseInArrayMode() {
    return this._isResponseInArrayMode;
  }
};
var NodePgSession = class _NodePgSession extends PgSession {
  constructor(client, dialect, schema, options = {}) {
    super(dialect);
    this.client = client;
    this.schema = schema;
    this.options = options;
    this.logger = options.logger ?? new NoopLogger();
    this.cache = options.cache ?? new NoopCache();
  }
  static [entityKind] = "NodePgSession";
  logger;
  cache;
  prepareQuery(query, fields, name, isResponseInArrayMode, customResultMapper, queryMetadata, cacheConfig) {
    return new NodePgPreparedQuery(
      this.client,
      query.sql,
      query.params,
      this.logger,
      this.cache,
      queryMetadata,
      cacheConfig,
      fields,
      name,
      isResponseInArrayMode,
      customResultMapper
    );
  }
  async transaction(transaction, config) {
    const session = this.client instanceof Pool2 ? new _NodePgSession(await this.client.connect(), this.dialect, this.schema, this.options) : this;
    const tx = new NodePgTransaction(this.dialect, session, this.schema);
    await tx.execute(sql`begin${config ? sql` ${tx.getTransactionConfigSQL(config)}` : void 0}`);
    try {
      const result = await transaction(tx);
      await tx.execute(sql`commit`);
      return result;
    } catch (error) {
      await tx.execute(sql`rollback`);
      throw error;
    } finally {
      if (this.client instanceof Pool2) {
        session.client.release();
      }
    }
  }
  async count(sql2) {
    const res = await this.execute(sql2);
    return Number(
      res["rows"][0]["count"]
    );
  }
};
var NodePgTransaction = class _NodePgTransaction extends PgTransaction {
  static [entityKind] = "NodePgTransaction";
  async transaction(transaction) {
    const savepointName = `sp${this.nestedIndex + 1}`;
    const tx = new _NodePgTransaction(
      this.dialect,
      this.session,
      this.schema,
      this.nestedIndex + 1
    );
    await tx.execute(sql.raw(`savepoint ${savepointName}`));
    try {
      const result = await transaction(tx);
      await tx.execute(sql.raw(`release savepoint ${savepointName}`));
      return result;
    } catch (err) {
      await tx.execute(sql.raw(`rollback to savepoint ${savepointName}`));
      throw err;
    }
  }
};
var NodePgDriver = class {
  constructor(client, dialect, options = {}) {
    this.client = client;
    this.dialect = dialect;
    this.options = options;
  }
  static [entityKind] = "NodePgDriver";
  createSession(schema) {
    return new NodePgSession(this.client, this.dialect, schema, {
      logger: this.options.logger,
      cache: this.options.cache
    });
  }
};
var NodePgDatabase = class extends PgDatabase {
  static [entityKind] = "NodePgDatabase";
};
function construct(client, config = {}) {
  const dialect = new PgDialect({ casing: config.casing });
  let logger;
  if (config.logger === true) {
    logger = new DefaultLogger();
  } else if (config.logger !== false) {
    logger = config.logger;
  }
  let schema;
  if (config.schema) {
    const tablesConfig = extractTablesRelationalConfig(
      config.schema,
      createTableRelationsHelpers
    );
    schema = {
      fullSchema: config.schema,
      schema: tablesConfig.tables,
      tableNamesMap: tablesConfig.tableNamesMap
    };
  }
  const driver = new NodePgDriver(client, dialect, { logger, cache: config.cache });
  const session = driver.createSession(schema);
  const db = new NodePgDatabase(dialect, session, schema);
  db.$client = client;
  db.$cache = config.cache;
  if (db.$cache) {
    db.$cache["invalidate"] = config.cache?.onMutate;
  }
  return db;
}
function drizzle(...params) {
  if (typeof params[0] === "string") {
    const instance = new esm_default.Pool({
      connectionString: params[0]
    });
    return construct(instance, params[1]);
  }
  if (isConfig(params[0])) {
    const { connection, client, ...drizzleConfig } = params[0];
    if (client) return construct(client, drizzleConfig);
    const instance = typeof connection === "string" ? new esm_default.Pool({
      connectionString: connection
    }) : new esm_default.Pool(connection);
    return construct(instance, drizzleConfig);
  }
  return construct(params[0], params[1]);
}
((drizzle2) => {
  function mock(config) {
    return construct({}, config);
  }
  drizzle2.mock = mock;
})(drizzle || (drizzle = {}));
var { Pool: Pool22 } = esm_default;
function createDatabase(databaseUrl, options = {}) {
  const pool = new Pool22({
    connectionString: databaseUrl,
    max: options.max ?? 10,
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 5e3
  });
  pool.on("error", (error) => {
    console.error("[db] \u7A7A\u95F2\u8FDE\u63A5\u5F02\u5E38\uFF1A", error.message);
  });
  const db = drizzle(pool, { schema: schema_exports });
  return { pool, db };
}
var DEFAULT_GITEE_API_BASE = "https://api.gitee.com/enterprises";
function readBool(value) {
  if (!value) return false;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}
function readString(value) {
  return value?.trim() ?? "";
}
function loadGiteeConfig(env = process.env) {
  return {
    enabled: readBool(env.GITEE_ENABLED),
    apiBase: readString(env.GITEE_API_BASE) || DEFAULT_GITEE_API_BASE,
    enterpriseId: readString(env.GITEE_ENTERPRISE_ID),
    token: readString(env.GITEE_TOKEN),
    namespace: readString(env.GITEE_NAMESPACE),
    ownerId: readString(env.GITEE_OWNER_ID),
    reqTypeId: readString(env.GITEE_REQ_TYPE_ID),
    designReviewStateId: readString(env.GITEE_DESIGN_REVIEW_STATE_ID)
  };
}
function getGiteeSetupStatus(config) {
  const missing = [];
  if (!config.enabled) missing.push("GITEE_ENABLED");
  if (!config.apiBase) missing.push("GITEE_API_BASE");
  if (!config.enterpriseId) missing.push("GITEE_ENTERPRISE_ID");
  if (!config.token) missing.push("GITEE_TOKEN");
  if (!config.namespace) missing.push("GITEE_NAMESPACE");
  return {
    enabled: config.enabled,
    configured: config.enabled && missing.length === 0,
    missing
  };
}
function sanitizeSecretText(text2, secrets = []) {
  let result = String(text2 ?? "");
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      result = result.split(secret).join("***");
    }
  }
  result = result.replace(/oauth2:[^@\s/]+@/gi, "oauth2:***@");
  result = result.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer ***");
  result = result.replace(/((?:access_)?token|password|secret)=([^&\s]+)/gi, "$1=***");
  return result;
}
var GiteeProvisionError = class extends Error {
  step;
  constructor(step, message) {
    super(message);
    this.name = "GiteeProvisionError";
    this.step = step;
  }
};
var SYSTEM_ROLES = ["admin", "member"];
var PROJECT_ROLES = ["owner", "editor", "viewer"];
var COMMENT_ENTITY_TYPES = ["idea", "requirement", "module", "task", "project"];
var TRIAGE_DECISIONS = [
  "queue_after_current",
  "prioritize_new",
  "merge_into_current",
  "link_existing",
  "dismiss",
  "keep_as_new"
];
var RUN_STATE_LABELS = {
  planning: "\u89C4\u5212\u4E2D",
  running: "\u81EA\u52A8\u63A8\u8FDB\u4E2D",
  waiting_acceptance: "\u7B49\u5F85\u9636\u6BB5\u9A8C\u6536",
  waiting_decision: "\u7B49\u5F85\u51B2\u7A81\u51B3\u7B56",
  blocked: "\u4EFB\u52A1\u5361\u4F4F\u4E86",
  paused: "\u5DF2\u6682\u505C",
  done: "\u5DF2\u5B8C\u6210"
};
var PRODUCT_TYPES = ["web", "mini_program", "desktop", "internal"];
var PRODUCT_TYPE_LABELS = {
  web: "\u7F51\u9875\u540E\u53F0",
  mini_program: "\u5C0F\u7A0B\u5E8F",
  desktop: "\u684C\u9762\u5DE5\u5177",
  internal: "\u5185\u90E8\u5DE5\u5177"
};
var PRODUCT_TYPE_ALIASES = {
  web: "web",
  website: "web",
  "\u7F51\u9875\u540E\u53F0": "web",
  "\u7F51\u9875": "web",
  "\u7F51\u7AD9": "web",
  "\u7BA1\u7406\u540E\u53F0": "web",
  mini_program: "mini_program",
  "mini-program": "mini_program",
  miniprogram: "mini_program",
  mp: "mini_program",
  "\u5C0F\u7A0B\u5E8F": "mini_program",
  "\u5FAE\u4FE1\u5C0F\u7A0B\u5E8F": "mini_program",
  desktop: "desktop",
  app: "desktop",
  "\u684C\u9762\u5DE5\u5177": "desktop",
  "\u684C\u9762\u5E94\u7528": "desktop",
  "\u684C\u9762": "desktop",
  internal: "internal",
  "\u5185\u90E8\u5DE5\u5177": "internal",
  "\u5185\u90E8\u7CFB\u7EDF": "internal",
  "\u5185\u90E8": "internal"
};
function normalizeProductType(value) {
  if (typeof value !== "string") return null;
  const key = value.trim().toLowerCase();
  if (!key) return null;
  return PRODUCT_TYPE_ALIASES[key] ?? PRODUCT_TYPE_ALIASES[value.trim()] ?? null;
}
var CYCLES = ["2w", "1m", "longer"];
var CYCLE_ALIASES = {
  "2w": "2w",
  "2\u5468": "2w",
  "2 \u5468": "2w",
  "\u4E24\u5468": "2w",
  "1m": "1m",
  "1\u4E2A\u6708": "1m",
  "1 \u4E2A\u6708": "1m",
  "\u4E00\u4E2A\u6708": "1m",
  longer: "longer",
  "\u66F4\u4E45": "longer",
  "\u957F\u671F": "longer",
  "3\u4E2A\u6708\u4EE5\u4E0A": "longer",
  "3 \u4E2A\u6708\u4EE5\u4E0A": "longer"
};
function normalizeCycle(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return CYCLE_ALIASES[trimmed.toLowerCase()] ?? CYCLE_ALIASES[trimmed] ?? null;
}
var TEAM_SIZES = ["1", "2-4", "5+"];
var TEAM_SIZE_ALIASES = {
  "1": "1",
  "1\u4EBA": "1",
  "1 \u4EBA": "1",
  "\u4E00\u4E2A\u4EBA": "1",
  "2-4": "2-4",
  "2\u20134": "2-4",
  "2~4": "2-4",
  "2\u52304\u4EBA": "2-4",
  "2-4\u4EBA": "2-4",
  "2 \u5230 4 \u4EBA": "2-4",
  "2-4 \u4EBA": "2-4",
  "2\u20134 \u4EBA": "2-4",
  "3-4\u4EBA": "2-4",
  "3\u20134 \u4EBA": "2-4",
  "5+": "5+",
  "5+\u4EBA": "5+",
  "5\u4EBA\u4EE5\u4E0A": "5+",
  "5 \u4EBA\u4EE5\u4E0A": "5+",
  "5\u4EBA\u53CA\u4EE5\u4E0A": "5+",
  "5 \u4EBA\u53CA\u4EE5\u4E0A": "5+"
};
function normalizeTeamSize(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return TEAM_SIZE_ALIASES[trimmed.toLowerCase()] ?? TEAM_SIZE_ALIASES[trimmed] ?? null;
}
var REQUIREMENT_BODY_HEADINGS = {
  problem: "\u8981\u89E3\u51B3\u4EC0\u4E48\uFF1A",
  scope: "\u8FD9\u6B21\u505A\u4EC0\u4E48\uFF1A",
  outOfScope: "\u8FD9\u6B21\u5148\u4E0D\u505A\uFF1A",
  acceptance: "\u600E\u4E48\u7B97\u5B8C\u6210\uFF1A"
};
var REQUIREMENT_BODY_HEADING_ORDER = [
  REQUIREMENT_BODY_HEADINGS.problem,
  REQUIREMENT_BODY_HEADINGS.scope,
  REQUIREMENT_BODY_HEADINGS.outOfScope,
  REQUIREMENT_BODY_HEADINGS.acceptance
];
var MODEL_CHANNEL_PRESETS = [
  "deepseek",
  "openai",
  "qwen",
  "kimi",
  "zhipu",
  "openrouter",
  "ollama",
  "custom"
];
var MODEL_CHANNEL_CAPABILITIES = ["chat", "coding"];
var MODEL_ACCESS_DECISIONS = ["approve", "reject", "revoke"];
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json2 = JSON.stringify(obj, null, 2);
  return json2.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}
var makeIssue = (params) => {
  const { data, path: path11, errorMaps, issueData } = params;
  const fullPath = [...path11, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage2 = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage2 = map(fullIssue, { data, defaultError: errorMessage2 }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage2
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));
var ParseInputLazyPath = class {
  constructor(parent, value, path11, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path11;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version2) {
  if ((version2 === "v4" || !version2) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version2 === "v6" || !version2) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version2) {
  if ((version2 === "v4" || !version2) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version2 === "v6" || !version2) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index2) {
    return new _ZodObject({
      ...this._def,
      catchall: index2
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types22, params) => {
  return new ZodUnion({
    options: types22,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index2 = 0; index2 < a.length; index2++) {
      const itemA = a[index2];
      const itemB = b[index2];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index2) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index2, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index2, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;
var usernameSchema = external_exports.string({
  required_error: "\u8BF7\u8F93\u5165\u7528\u6237\u540D",
  invalid_type_error: "\u7528\u6237\u540D\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(2, "\u7528\u6237\u540D\u81F3\u5C11 2 \u4F4D").max(32, "\u7528\u6237\u540D\u6700\u591A 32 \u4F4D").regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/, "\u7528\u6237\u540D\u53EA\u80FD\u5305\u542B\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u3001\u70B9\u548C\u77ED\u6A2A\u7EBF\uFF0C\u4E14\u4EE5\u5B57\u6BCD\u6216\u6570\u5B57\u5F00\u5934").transform((value) => value.toLowerCase());
var displayNameSchema = external_exports.string({
  required_error: "\u8BF7\u8F93\u5165\u6635\u79F0",
  invalid_type_error: "\u6635\u79F0\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u8F93\u5165\u6635\u79F0").max(32, "\u6635\u79F0\u6700\u591A 32 \u4E2A\u5B57");
var passwordSchema = external_exports.string({
  required_error: "\u8BF7\u8F93\u5165\u5BC6\u7801",
  invalid_type_error: "\u5BC6\u7801\u683C\u5F0F\u4E0D\u5BF9"
}).min(8, "\u5BC6\u7801\u81F3\u5C11 8 \u4F4D").max(128, "\u5BC6\u7801\u6700\u591A 128 \u4F4D");
var loginSchema = external_exports.object({
  username: usernameSchema,
  password: external_exports.string({ required_error: "\u8BF7\u8F93\u5165\u5BC6\u7801", invalid_type_error: "\u5BC6\u7801\u683C\u5F0F\u4E0D\u5BF9" }).min(1, "\u8BF7\u8F93\u5165\u5BC6\u7801").max(128, "\u5BC6\u7801\u6700\u591A 128 \u4F4D")
});
var registerSchema = external_exports.object({
  inviteCode: external_exports.preprocess(
    (value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? void 0 : trimmed.toUpperCase();
    },
    external_exports.string({ invalid_type_error: "\u9080\u8BF7\u7801\u683C\u5F0F\u4E0D\u5BF9" }).min(4, "\u8BF7\u8F93\u5165\u6B63\u786E\u7684\u9080\u8BF7\u7801").max(64, "\u9080\u8BF7\u7801\u592A\u957F\uFF0C\u8BF7\u68C0\u67E5\u662F\u5426\u590D\u5236\u5B8C\u6574").optional()
  ),
  username: usernameSchema,
  displayName: displayNameSchema,
  password: passwordSchema
});
var setupSchema = external_exports.object({
  username: usernameSchema,
  displayName: displayNameSchema,
  password: passwordSchema
});
var projectNameSchema = external_exports.string({
  required_error: "\u8BF7\u8F93\u5165\u9879\u76EE\u540D\u79F0",
  invalid_type_error: "\u9879\u76EE\u540D\u79F0\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u8F93\u5165\u9879\u76EE\u540D\u79F0").max(80, "\u9879\u76EE\u540D\u79F0\u6700\u591A 80 \u4E2A\u5B57");
var projectDescriptionSchema = external_exports.string({ invalid_type_error: "\u9879\u76EE\u63CF\u8FF0\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(1e3, "\u9879\u76EE\u63CF\u8FF0\u6700\u591A 1000 \u4E2A\u5B57");
var wizardIdeaSchema = external_exports.string({
  required_error: "\u8BF7\u5199\u4E00\u53E5\u9879\u76EE\u60F3\u6CD5",
  invalid_type_error: "\u9879\u76EE\u60F3\u6CD5\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u5199\u4E00\u53E5\u9879\u76EE\u60F3\u6CD5").max(1e3, "\u9879\u76EE\u60F3\u6CD5\u6700\u591A 1000 \u4E2A\u5B57");
var wizardAudienceSchema = external_exports.string({
  required_error: "\u8BF7\u586B\u5199\u76EE\u6807\u7528\u6237",
  invalid_type_error: "\u76EE\u6807\u7528\u6237\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u586B\u5199\u76EE\u6807\u7528\u6237").max(200, "\u76EE\u6807\u7528\u6237\u6700\u591A 200 \u4E2A\u5B57");
var productTypeSchema = external_exports.preprocess(
  (value) => typeof value === "string" ? normalizeProductType(value) ?? value : value,
  external_exports.enum(PRODUCT_TYPES, {
    errorMap: () => ({ message: "\u4EA7\u54C1\u5F62\u6001\u53EA\u80FD\u662F\uFF1A\u7F51\u9875\u540E\u53F0\u3001\u5C0F\u7A0B\u5E8F\u3001\u684C\u9762\u5DE5\u5177\u6216\u5185\u90E8\u5DE5\u5177" })
  })
);
var cycleSchema = external_exports.preprocess(
  (value) => typeof value === "string" ? normalizeCycle(value) ?? value : value,
  external_exports.enum(CYCLES, {
    errorMap: () => ({ message: "\u671F\u671B\u5468\u671F\u53EA\u80FD\u662F\uFF1A2 \u5468\u30011 \u4E2A\u6708\u6216\u66F4\u4E45" })
  })
);
var teamSizeSchema = external_exports.preprocess(
  (value) => typeof value === "string" ? normalizeTeamSize(value) ?? value : value,
  external_exports.enum(TEAM_SIZES, {
    errorMap: () => ({ message: "\u56E2\u961F\u89C4\u6A21\u53EA\u80FD\u662F\uFF1A1 \u4EBA\u30012\u20134 \u4EBA\u6216 5 \u4EBA\u4EE5\u4E0A" })
  })
);
var wizardPlanSchema = external_exports.object({
  name: projectNameSchema,
  idea: wizardIdeaSchema,
  audience: wizardAudienceSchema,
  productType: productTypeSchema,
  cycle: cycleSchema,
  teamSize: teamSizeSchema
});
var wizardSelectionSchema = external_exports.object({
  idea: wizardIdeaSchema,
  audience: wizardAudienceSchema,
  productType: productTypeSchema,
  cycle: cycleSchema,
  teamSize: teamSizeSchema,
  planId: external_exports.string({
    required_error: "\u8BF7\u9009\u62E9\u4E00\u5957\u6280\u672F\u65B9\u6848",
    invalid_type_error: "\u6280\u672F\u65B9\u6848\u7F16\u53F7\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().min(1, "\u8BF7\u9009\u62E9\u4E00\u5957\u6280\u672F\u65B9\u6848").max(80, "\u6280\u672F\u65B9\u6848\u7F16\u53F7\u592A\u957F")
});
var techPlanOptionSchema = external_exports.object({
  id: external_exports.string({ required_error: "\u65B9\u6848\u7F16\u53F7\u4E0D\u80FD\u4E3A\u7A7A", invalid_type_error: "\u65B9\u6848\u7F16\u53F7\u683C\u5F0F\u4E0D\u5BF9" }).trim().min(1, "\u65B9\u6848\u7F16\u53F7\u4E0D\u80FD\u4E3A\u7A7A").max(80, "\u65B9\u6848\u7F16\u53F7\u6700\u591A 80 \u4E2A\u5B57\u7B26"),
  name: external_exports.string({ required_error: "\u65B9\u6848\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A", invalid_type_error: "\u65B9\u6848\u540D\u79F0\u683C\u5F0F\u4E0D\u5BF9" }).trim().min(1, "\u65B9\u6848\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A").max(120, "\u65B9\u6848\u540D\u79F0\u6700\u591A 120 \u4E2A\u5B57"),
  summary: external_exports.string({ required_error: "\u65B9\u6848\u8BF4\u660E\u4E0D\u80FD\u4E3A\u7A7A", invalid_type_error: "\u65B9\u6848\u8BF4\u660E\u683C\u5F0F\u4E0D\u5BF9" }).trim().min(1, "\u65B9\u6848\u8BF4\u660E\u4E0D\u80FD\u4E3A\u7A7A").max(600, "\u65B9\u6848\u8BF4\u660E\u6700\u591A 600 \u4E2A\u5B57"),
  stack: external_exports.array(external_exports.string().trim().min(1, "\u6280\u672F\u6808\u6761\u76EE\u4E0D\u80FD\u4E3A\u7A7A").max(80, "\u6280\u672F\u6808\u6761\u76EE\u6700\u591A 80 \u4E2A\u5B57\u7B26")).min(1, "\u8BF7\u81F3\u5C11\u586B\u5199\u4E00\u9879\u6280\u672F\u6808").max(12, "\u6280\u672F\u6808\u6700\u591A 12 \u9879"),
  timeline: external_exports.string().trim().min(1, "\u8BF7\u586B\u5199\u9884\u8BA1\u5468\u671F").max(80, "\u9884\u8BA1\u5468\u671F\u6700\u591A 80 \u4E2A\u5B57"),
  reversibility: external_exports.string().trim().min(1, "\u8BF7\u586B\u5199\u4EE5\u540E\u597D\u4E0D\u597D\u6539").max(300, "\u53EF\u9006\u6027\u8BF4\u660E\u6700\u591A 300 \u4E2A\u5B57"),
  costLevel: external_exports.string().trim().min(1, "\u8BF7\u586B\u5199\u8D39\u7528\u611F\u53D7").max(40, "\u8D39\u7528\u611F\u53D7\u6700\u591A 40 \u4E2A\u5B57"),
  pros: external_exports.array(external_exports.string().trim().min(1).max(200, "\u4F18\u70B9\u6700\u591A 200 \u4E2A\u5B57")).max(3, "\u4F18\u70B9\u6700\u591A\u5199 3 \u6761"),
  cons: external_exports.array(external_exports.string().trim().min(1).max(200, "\u53D6\u820D\u6700\u591A 200 \u4E2A\u5B57")).max(3, "\u53D6\u820D\u6700\u591A\u5199 3 \u6761"),
  recommended: external_exports.boolean({ invalid_type_error: "\u662F\u5426\u63A8\u8350\u683C\u5F0F\u4E0D\u5BF9" }).optional().default(false),
  reason: external_exports.string().trim().max(300, "\u63A8\u8350\u7406\u7531\u6700\u591A 300 \u4E2A\u5B57").optional().default("")
});
var techPlanResultSchema = external_exports.object({
  summary: external_exports.string().trim().min(1, "\u8BF7\u586B\u5199\u4E00\u53E5\u8BDD\u65B9\u6848\u6982\u8FF0").max(1e3, "\u65B9\u6848\u6982\u8FF0\u6700\u591A 1000 \u4E2A\u5B57"),
  options: external_exports.array(techPlanOptionSchema).min(2, "\u81F3\u5C11\u9700\u8981 2 \u5957\u6280\u672F\u65B9\u6848").max(3, "\u6700\u591A\u7ED9\u51FA 3 \u5957\u6280\u672F\u65B9\u6848"),
  recommendedId: external_exports.string().trim().min(1, "\u8BF7\u6807\u51FA\u4E00\u5957\u63A8\u8350\u65B9\u6848").max(80)
});
var createProjectSchema = external_exports.object({
  name: projectNameSchema,
  description: projectDescriptionSchema.optional().default(""),
  wizard: wizardSelectionSchema.optional(),
  techPlan: techPlanOptionSchema.optional()
}).superRefine((value, ctx) => {
  if (value.techPlan && !value.wizard) {
    ctx.addIssue({
      code: external_exports.ZodIssueCode.custom,
      message: "\u8BF7\u5148\u5B8C\u6210\u9879\u76EE\u521B\u5EFA\u5411\u5BFC\uFF0C\u518D\u63D0\u4EA4\u9009\u4E2D\u7684\u6280\u672F\u65B9\u6848",
      path: ["wizard"]
    });
  }
});
var giteeUrlSchema = external_exports.string({ invalid_type_error: "\u4ED3\u5E93\u5730\u5740\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(500, "\u4ED3\u5E93\u5730\u5740\u6700\u591A 500 \u4E2A\u5B57\u7B26").refine((value) => value === "" || /^https?:\/\/\S+$/.test(value), "\u4ED3\u5E93\u5730\u5740\u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934");
var updateProjectSchema = external_exports.object({
  name: projectNameSchema.optional(),
  description: projectDescriptionSchema.optional(),
  status: external_exports.enum(["active", "archived"], {
    errorMap: () => ({ message: "\u9879\u76EE\u72B6\u6001\u53EA\u80FD\u662F\u8FDB\u884C\u4E2D\u6216\u5DF2\u5F52\u6863" })
  }).optional(),
  techStack: external_exports.record(external_exports.string(), external_exports.unknown()).optional(),
  giteeUrl: giteeUrlSchema.nullable().optional()
}).refine((value) => Object.keys(value).length > 0, { message: "\u6CA1\u6709\u9700\u8981\u4FEE\u6539\u7684\u5185\u5BB9" });
var addMemberSchema = external_exports.object({
  username: usernameSchema,
  role: external_exports.enum(PROJECT_ROLES, {
    errorMap: () => ({ message: "\u9879\u76EE\u89D2\u8272\u53EA\u80FD\u662F\u8D1F\u8D23\u4EBA\u3001\u53EF\u7F16\u8F91\u6216\u53EA\u8BFB" })
  })
});
var updateMemberSchema = external_exports.object({
  role: external_exports.enum(PROJECT_ROLES, {
    errorMap: () => ({ message: "\u9879\u76EE\u89D2\u8272\u53EA\u80FD\u662F\u8D1F\u8D23\u4EBA\u3001\u53EF\u7F16\u8F91\u6216\u53EA\u8BFB" })
  })
});
var createInviteSchema = external_exports.object({
  note: external_exports.string({ invalid_type_error: "\u5907\u6CE8\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(200, "\u5907\u6CE8\u6700\u591A 200 \u4E2A\u5B57").optional().default(""),
  expiresInDays: external_exports.number({ invalid_type_error: "\u6709\u6548\u671F\u683C\u5F0F\u4E0D\u5BF9" }).int("\u6709\u6548\u671F\u5FC5\u987B\u662F\u6574\u6570\u5929\u6570").min(1, "\u6709\u6548\u671F\u81F3\u5C11 1 \u5929").max(90, "\u6709\u6548\u671F\u6700\u591A 90 \u5929").optional().default(7)
});
var createUserSchema = external_exports.object({
  username: usernameSchema,
  displayName: displayNameSchema,
  password: passwordSchema,
  role: external_exports.enum(SYSTEM_ROLES, { errorMap: () => ({ message: "\u8D26\u53F7\u8EAB\u4EFD\u53EA\u80FD\u662F\u7BA1\u7406\u5458\u6216\u6210\u5458" }) }).optional().default("member")
});
var updateUserSchema = external_exports.object({
  disabled: external_exports.boolean({
    required_error: "\u8BF7\u6307\u5B9A\u542F\u7528\u6216\u7981\u7528",
    invalid_type_error: "\u542F\u7528\u72B6\u6001\u683C\u5F0F\u4E0D\u5BF9"
  })
});
var ideaRawTextSchema = external_exports.string({
  required_error: "\u8BF7\u5199\u4E0B\u4F60\u7684\u60F3\u6CD5",
  invalid_type_error: "\u60F3\u6CD5\u5185\u5BB9\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u5199\u4E0B\u4F60\u7684\u60F3\u6CD5").max(2e3, "\u60F3\u6CD5\u6700\u591A 2000 \u4E2A\u5B57");
var createIdeaSchema = external_exports.object({
  rawText: ideaRawTextSchema
});
var ideaAnswerSchema = external_exports.object({
  questionId: external_exports.string({
    required_error: "\u95EE\u9898\u7F16\u53F7\u4E0D\u80FD\u4E3A\u7A7A",
    invalid_type_error: "\u95EE\u9898\u7F16\u53F7\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().min(1, "\u95EE\u9898\u7F16\u53F7\u4E0D\u80FD\u4E3A\u7A7A").max(60, "\u95EE\u9898\u7F16\u53F7\u592A\u957F"),
  optionId: external_exports.string({
    required_error: "\u8BF7\u9009\u62E9\u4E00\u4E2A\u9009\u9879",
    invalid_type_error: "\u9009\u9879\u7F16\u53F7\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().min(1, "\u8BF7\u9009\u62E9\u4E00\u4E2A\u9009\u9879").max(60, "\u9009\u9879\u7F16\u53F7\u592A\u957F"),
  text: external_exports.string({ invalid_type_error: "\u8865\u5145\u8BF4\u660E\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(500, "\u8865\u5145\u8BF4\u660E\u6700\u591A 500 \u4E2A\u5B57").optional()
});
var submitIdeaAnswersSchema = external_exports.object({
  answers: external_exports.array(ideaAnswerSchema, {
    required_error: "\u8BF7\u63D0\u4EA4\u6BCF\u9053\u9898\u7684\u7B54\u6848",
    invalid_type_error: "\u7B54\u6848\u683C\u5F0F\u4E0D\u5BF9"
  }).min(1, "\u8BF7\u5148\u628A\u6BCF\u9053\u9898\u90FD\u9009\u5B8C").max(3, "\u6700\u591A\u53EA\u80FD\u56DE\u7B54 3 \u9053\u95EE\u9898")
}).superRefine((value, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  for (const answer of value.answers) {
    if (seen.has(answer.questionId)) {
      ctx.addIssue({
        code: external_exports.ZodIssueCode.custom,
        message: "\u540C\u4E00\u9053\u95EE\u9898\u53EA\u9700\u56DE\u7B54\u4E00\u6B21",
        path: ["answers"]
      });
      break;
    }
    seen.add(answer.questionId);
  }
});
var reviseRequirementSchema = external_exports.object({
  feedback: external_exports.string({
    required_error: "\u8BF7\u5199\u4E0B\u4F60\u60F3\u4FEE\u6539\u7684\u5730\u65B9",
    invalid_type_error: "\u4FEE\u6539\u610F\u89C1\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().min(1, "\u8BF7\u5199\u4E0B\u4F60\u60F3\u4FEE\u6539\u7684\u5730\u65B9").max(1e3, "\u4FEE\u6539\u610F\u89C1\u6700\u591A 1000 \u4E2A\u5B57")
});
var returnTaskSchema = external_exports.object({
  feedback: external_exports.string({
    required_error: "\u8BF7\u5199\u4E0B\u8981\u8C03\u6574\u7684\u5730\u65B9",
    invalid_type_error: "\u8C03\u6574\u610F\u89C1\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().min(1, "\u8BF7\u5199\u4E0B\u8981\u8C03\u6574\u7684\u5730\u65B9").max(1e3, "\u8C03\u6574\u610F\u89C1\u6700\u591A 1000 \u4E2A\u5B57")
});
var uuidListSchema = (fieldLabel, max) => external_exports.array(
  external_exports.string({
    invalid_type_error: `${fieldLabel}\u683C\u5F0F\u4E0D\u5BF9`
  }).trim().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    `${fieldLabel}\u683C\u5F0F\u4E0D\u5BF9`
  ),
  { invalid_type_error: `${fieldLabel}\u5217\u8868\u683C\u5F0F\u4E0D\u5BF9` }
).max(max, `${fieldLabel}\u6700\u591A ${max} \u4E2A`);
var updateProjectReviewersSchema = external_exports.object({
  userIds: uuidListSchema("\u6210\u5458\u7F16\u53F7", 100)
});
var returnModuleSchema = external_exports.object({
  feedback: external_exports.string({
    required_error: "\u8BF7\u5199\u4E0B\u8981\u8C03\u6574\u7684\u5730\u65B9",
    invalid_type_error: "\u8C03\u6574\u610F\u89C1\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().min(1, "\u8BF7\u5199\u4E0B\u8981\u8C03\u6574\u7684\u5730\u65B9").max(1e3, "\u8C03\u6574\u610F\u89C1\u6700\u591A 1000 \u4E2A\u5B57"),
  taskIds: uuidListSchema("\u4EFB\u52A1\u7F16\u53F7", 100).optional()
});
var commentBodySchema = external_exports.string({
  required_error: "\u8BF7\u5199\u4E0B\u8BC4\u8BBA\u5185\u5BB9",
  invalid_type_error: "\u8BC4\u8BBA\u5185\u5BB9\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u5199\u4E0B\u8BC4\u8BBA\u5185\u5BB9").max(2e3, "\u8BC4\u8BBA\u6700\u591A 2000 \u4E2A\u5B57");
var createCommentSchema = external_exports.object({
  entityType: external_exports.enum(COMMENT_ENTITY_TYPES, {
    errorMap: () => ({ message: "\u8BC4\u8BBA\u5BF9\u8C61\u7C7B\u578B\u53EA\u80FD\u662F\u60F3\u6CD5\u3001\u9700\u6C42\u3001\u9636\u6BB5\u3001\u4EFB\u52A1\u6216\u9879\u76EE" })
  }),
  entityId: external_exports.string({
    required_error: "\u7F3A\u5C11\u8BC4\u8BBA\u5BF9\u8C61",
    invalid_type_error: "\u8BC4\u8BBA\u5BF9\u8C61\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "\u8BC4\u8BBA\u5BF9\u8C61\u683C\u5F0F\u4E0D\u5BF9"
  ),
  body: commentBodySchema,
  mentions: uuidListSchema("\u88AB@\u6210\u5458\u7F16\u53F7", 50).optional().default([])
});
var decideTriageSchema = external_exports.object({
  decision: external_exports.enum(TRIAGE_DECISIONS, {
    errorMap: () => ({ message: "\u8BF7\u9009\u62E9\u4E00\u79CD\u5904\u7406\u65B9\u5F0F" })
  }),
  note: external_exports.string({ invalid_type_error: "\u5907\u6CE8\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(500, "\u5907\u6CE8\u6700\u591A 500 \u4E2A\u5B57").optional(),
  targetRequirementId: external_exports.string({ invalid_type_error: "\u76EE\u6807\u9700\u6C42\u7F16\u53F7\u683C\u5F0F\u4E0D\u5BF9" }).trim().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "\u76EE\u6807\u9700\u6C42\u7F16\u53F7\u683C\u5F0F\u4E0D\u5BF9"
  ).optional()
});
var modelChannelNameSchema = external_exports.string({
  required_error: "\u8BF7\u586B\u5199\u901A\u9053\u540D\u79F0",
  invalid_type_error: "\u901A\u9053\u540D\u79F0\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u586B\u5199\u901A\u9053\u540D\u79F0").max(100, "\u901A\u9053\u540D\u79F0\u6700\u591A 100 \u4E2A\u5B57");
var modelChannelBaseUrlSchema = external_exports.string({
  required_error: "\u8BF7\u586B\u5199\u63A5\u53E3\u5730\u5740",
  invalid_type_error: "\u63A5\u53E3\u5730\u5740\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u586B\u5199\u63A5\u53E3\u5730\u5740").max(500, "\u63A5\u53E3\u5730\u5740\u6700\u591A 500 \u4E2A\u5B57\u7B26").refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}, "\u63A5\u53E3\u5730\u5740\u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934");
var modelChannelModelNameSchema = external_exports.string({
  required_error: "\u8BF7\u586B\u5199\u6A21\u578B\u540D\u79F0",
  invalid_type_error: "\u6A21\u578B\u540D\u79F0\u683C\u5F0F\u4E0D\u5BF9"
}).trim().min(1, "\u8BF7\u586B\u5199\u9ED8\u8BA4\u6A21\u578B").max(160, "\u6A21\u578B\u540D\u79F0\u6700\u591A 160 \u4E2A\u5B57\u7B26");
var modelChannelSettingsShape = {
  provider: external_exports.literal("openai_compatible", {
    errorMap: () => ({ message: "\u76EE\u524D\u53EA\u652F\u6301 OpenAI \u517C\u5BB9\u63A5\u53E3\uFF08openai_compatible\uFF09" })
  }).optional().default("openai_compatible"),
  preset: external_exports.enum(MODEL_CHANNEL_PRESETS, {
    errorMap: () => ({ message: "\u901A\u9053\u9884\u8BBE\u53EA\u80FD\u662F deepseek\u3001openai\u3001qwen\u3001kimi\u3001zhipu\u3001openrouter\u3001ollama \u6216 custom" })
  }).nullable().optional(),
  baseUrl: modelChannelBaseUrlSchema,
  apiKey: external_exports.string({ invalid_type_error: "\u5BC6\u94A5\u683C\u5F0F\u4E0D\u5BF9" }).max(1e3, "\u5BC6\u94A5\u6700\u591A 1000 \u4E2A\u5B57\u7B26").optional(),
  defaultModel: modelChannelModelNameSchema,
  models: external_exports.array(
    external_exports.string({ invalid_type_error: "\u53EF\u9009\u6A21\u578B\u540D\u79F0\u683C\u5F0F\u4E0D\u5BF9" }).trim().min(1, "\u53EF\u9009\u6A21\u578B\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A").max(160, "\u6A21\u578B\u540D\u79F0\u6700\u591A 160 \u4E2A\u5B57\u7B26"),
    { invalid_type_error: "\u53EF\u9009\u6A21\u578B\u5217\u8868\u683C\u5F0F\u4E0D\u5BF9" }
  ).max(50, "\u53EF\u9009\u6A21\u578B\u6700\u591A 50 \u4E2A").optional(),
  capabilities: external_exports.array(
    external_exports.enum(MODEL_CHANNEL_CAPABILITIES, {
      errorMap: () => ({ message: "\u6A21\u578B\u80FD\u529B\u53EA\u80FD\u662F chat \u6216 coding" })
    }),
    { invalid_type_error: "\u6A21\u578B\u80FD\u529B\u5217\u8868\u683C\u5F0F\u4E0D\u5BF9" }
  ).min(1, "\u81F3\u5C11\u9700\u8981\u4FDD\u7559\u4E00\u79CD\u6A21\u578B\u80FD\u529B").max(2, "\u6A21\u578B\u80FD\u529B\u6700\u591A 2 \u9879").optional(),
  supportsTools: external_exports.boolean({ invalid_type_error: "\u662F\u5426\u652F\u6301\u5DE5\u5177\u8C03\u7528\u683C\u5F0F\u4E0D\u5BF9" }).optional(),
  enabled: external_exports.boolean({ invalid_type_error: "\u662F\u5426\u542F\u7528\u683C\u5F0F\u4E0D\u5BF9" }).optional(),
  timeoutMs: external_exports.number({ invalid_type_error: "\u8D85\u65F6\u65F6\u95F4\u683C\u5F0F\u4E0D\u5BF9" }).int("\u8D85\u65F6\u65F6\u95F4\u9700\u8981\u662F\u6574\u6570\u6BEB\u79D2").min(1e3, "\u8D85\u65F6\u65F6\u95F4\u9700\u8981\u5728 1000\u2013600000 \u6BEB\u79D2\u4E4B\u95F4").max(6e5, "\u8D85\u65F6\u65F6\u95F4\u9700\u8981\u5728 1000\u2013600000 \u6BEB\u79D2\u4E4B\u95F4").nullable().optional()
};
function normalizeChannelModels(models) {
  if (models === void 0) return void 0;
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of models) {
    const name = item.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}
function normalizeCapabilities(capabilities) {
  if (capabilities === void 0) return void 0;
  return [...new Set(capabilities)];
}
var createModelChannelSchema = external_exports.object({
  name: modelChannelNameSchema,
  ...modelChannelSettingsShape,
  requestable: external_exports.boolean({ invalid_type_error: "\u662F\u5426\u5F00\u653E\u7533\u8BF7\u683C\u5F0F\u4E0D\u5BF9" }).optional()
}).transform((value) => ({
  ...value,
  models: normalizeChannelModels(value.models) ?? [],
  capabilities: normalizeCapabilities(value.capabilities) ?? ["chat", "coding"]
}));
var updateModelChannelSchema = external_exports.object({
  name: modelChannelNameSchema.optional(),
  provider: external_exports.literal("openai_compatible", {
    errorMap: () => ({ message: "\u76EE\u524D\u53EA\u652F\u6301 OpenAI \u517C\u5BB9\u63A5\u53E3\uFF08openai_compatible\uFF09" })
  }).optional(),
  preset: external_exports.enum(MODEL_CHANNEL_PRESETS, {
    errorMap: () => ({ message: "\u901A\u9053\u9884\u8BBE\u53EA\u80FD\u662F deepseek\u3001openai\u3001qwen\u3001kimi\u3001zhipu\u3001openrouter\u3001ollama \u6216 custom" })
  }).nullable().optional(),
  baseUrl: modelChannelBaseUrlSchema.optional(),
  apiKey: external_exports.string({ invalid_type_error: "\u5BC6\u94A5\u683C\u5F0F\u4E0D\u5BF9" }).max(1e3, "\u5BC6\u94A5\u6700\u591A 1000 \u4E2A\u5B57\u7B26").optional(),
  defaultModel: modelChannelModelNameSchema.optional(),
  models: modelChannelSettingsShape.models,
  capabilities: modelChannelSettingsShape.capabilities,
  supportsTools: external_exports.boolean({ invalid_type_error: "\u662F\u5426\u652F\u6301\u5DE5\u5177\u8C03\u7528\u683C\u5F0F\u4E0D\u5BF9" }).optional(),
  enabled: external_exports.boolean({ invalid_type_error: "\u662F\u5426\u542F\u7528\u683C\u5F0F\u4E0D\u5BF9" }).optional(),
  timeoutMs: modelChannelSettingsShape.timeoutMs,
  requestable: external_exports.boolean({ invalid_type_error: "\u662F\u5426\u5F00\u653E\u7533\u8BF7\u683C\u5F0F\u4E0D\u5BF9" }).optional()
}).transform((value) => ({
  ...value,
  ...value.models !== void 0 ? { models: normalizeChannelModels(value.models) ?? [] } : {},
  ...value.capabilities !== void 0 ? { capabilities: normalizeCapabilities(value.capabilities) ?? [] } : {}
})).refine((value) => Object.keys(value).length > 0, { message: "\u6CA1\u6709\u9700\u8981\u4FEE\u6539\u7684\u5185\u5BB9" });
var testModelChannelSchema = external_exports.object({
  model: modelChannelModelNameSchema.optional()
});
var modelBindingEntrySchema = external_exports.object({
  channelId: external_exports.string({
    required_error: "\u8BF7\u9009\u62E9\u6A21\u578B\u901A\u9053",
    invalid_type_error: "\u6A21\u578B\u901A\u9053\u683C\u5F0F\u4E0D\u5BF9"
  }).trim().min(1, "\u8BF7\u9009\u62E9\u6A21\u578B\u901A\u9053").max(80, "\u6A21\u578B\u901A\u9053\u7F16\u53F7\u592A\u957F"),
  model: external_exports.string({ invalid_type_error: "\u6A21\u578B\u540D\u79F0\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(160, "\u6A21\u578B\u540D\u79F0\u6700\u591A 160 \u4E2A\u5B57\u7B26").nullable().optional()
});
var updateModelBindingsSchema = external_exports.object({
  chat: modelBindingEntrySchema.nullable().optional(),
  coding: modelBindingEntrySchema.nullable().optional()
}).refine((value) => value.chat !== void 0 || value.coding !== void 0, {
  message: "\u6CA1\u6709\u9700\u8981\u4FEE\u6539\u7684\u6A21\u578B\u8BBE\u7F6E"
});
var startTaskSchema = external_exports.object({
  model: modelBindingEntrySchema.nullable().optional()
});
var createModelAccessRequestSchema = external_exports.object({
  note: external_exports.string({ invalid_type_error: "\u7533\u8BF7\u8BF4\u660E\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(500, "\u7533\u8BF7\u8BF4\u660E\u6700\u591A 500 \u4E2A\u5B57").optional().default("")
});
var decideModelAccessRequestSchema = external_exports.object({
  decision: external_exports.enum(MODEL_ACCESS_DECISIONS, {
    errorMap: () => ({ message: "\u5BA1\u6279\u64CD\u4F5C\u53EA\u80FD\u662F approve\u3001reject \u6216 revoke" })
  }),
  note: external_exports.string({ invalid_type_error: "\u5BA1\u6279\u5907\u6CE8\u683C\u5F0F\u4E0D\u5BF9" }).trim().max(500, "\u5BA1\u6279\u5907\u6CE8\u6700\u591A 500 \u4E2A\u5B57").optional().default("")
});
var updateRegistrationSettingsSchema = external_exports.object({
  registrationEnabled: external_exports.boolean({
    required_error: "\u8BF7\u6307\u5B9A\u662F\u5426\u5F00\u653E\u81EA\u52A9\u6CE8\u518C",
    invalid_type_error: "\u662F\u5426\u5F00\u653E\u81EA\u52A9\u6CE8\u518C\u683C\u5F0F\u4E0D\u5BF9"
  })
});
var DEFAULT_LOGIN_RATE_LIMIT_WINDOW_MS = 5 * 60 * 1e3;
var AUDIT_ACTIONS = {
  AUTH_LOGIN: "auth.login",
  AUTH_LOGIN_FAILED: "auth.login_failed",
  AUTH_LOGOUT: "auth.logout",
  AUTH_REGISTER: "auth.register",
  ADMIN_BOOTSTRAP: "admin.bootstrap",
  ADMIN_USER_CREATE: "admin.user.create",
  ADMIN_USER_ENABLE: "admin.user.enable",
  ADMIN_USER_DISABLE: "admin.user.disable",
  ADMIN_INVITE_CREATE: "admin.invite.create",
  ADMIN_INVITE_REVOKE: "admin.invite.revoke",
  PROJECT_CREATE: "project.create",
  PROJECT_UPDATE: "project.update",
  PROJECT_MEMBER_ADD: "project.member.add",
  PROJECT_MEMBER_UPDATE: "project.member.update",
  PROJECT_MEMBER_REMOVE: "project.member.remove",
  PROJECT_TECH_PLAN_SELECT: "project.tech_plan.select",
  PROJECT_PROVISION_RETRY: "project.provision.retry",
  IDEA_CREATE: "idea.create",
  IDEA_ANSWER: "idea.answer",
  IDEA_REJECT: "idea.reject",
  REQUIREMENT_REVISE: "requirement.revise",
  REQUIREMENT_CONFIRM: "requirement.confirm",
  REQUIREMENT_DONE: "requirement.done",
  MODULE_ACCEPT: "module.accept",
  MODULE_RETURN: "module.return",
  MODULE_DONE: "module.done",
  PROJECT_RUN_STATE: "project.run_state",
  PROJECT_PAUSE: "project.pause",
  PROJECT_RESUME: "project.resume",
  PROJECT_REVIEWERS_UPDATE: "project.reviewers.update",
  TASK_START: "task.start",
  TASK_CANCEL: "task.cancel",
  TASK_ACCEPT: "task.accept",
  TASK_RETURN: "task.return",
  TASK_RUN_SUCCESS: "task.run.success",
  TASK_RUN_FAILED: "task.run.failed",
  TASK_RUN_CANCELED: "task.run.canceled",
  COMMENT_CREATE: "comment.create",
  COMMENT_DELETE: "comment.delete",
  NOTIFICATION_READ: "notification.read",
  IDEA_TRIAGE_CREATE: "idea_triage.create",
  IDEA_TRIAGE_DECIDE: "idea_triage.decide",
  MODEL_CHANNEL_CREATE: "model_channel.create",
  MODEL_CHANNEL_UPDATE: "model_channel.update",
  MODEL_CHANNEL_DELETE: "model_channel.delete",
  MODEL_CHANNEL_TEST: "model_channel.test",
  MODEL_BINDING_UPDATE: "model_binding.update",
  PERSONAL_MODEL_CHANNEL_CREATE: "personal_model_channel.create",
  PERSONAL_MODEL_CHANNEL_UPDATE: "personal_model_channel.update",
  PERSONAL_MODEL_CHANNEL_DELETE: "personal_model_channel.delete",
  PERSONAL_MODEL_CHANNEL_TEST: "personal_model_channel.test",
  MODEL_ACCESS_REQUEST: "model_access.request",
  MODEL_ACCESS_DECIDE: "model_access.decide",
  SETTINGS_UPDATE: "settings.update"
};
function normalizeProjectIdent(slug, projectName) {
  const raw = String(slug ?? "").toLowerCase();
  let ident = raw.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36).replace(/-+$/g, "");
  if (ident) return ident;
  let hash = 0;
  for (const ch of projectName) {
    hash = hash * 31 + (ch.codePointAt(0) ?? 0) >>> 0;
  }
  ident = `project-${hash.toString(36)}`;
  return ident;
}
function normalizeNamespace(namespace) {
  const cleaned = String(namespace ?? "").trim().replace(/^\/+|\/+$/g, "");
  return cleaned || "flux-pm";
}
function resolveProjectRepos(input) {
  const productType = normalizeProductType(input.productType) ?? "web";
  const ident = normalizeProjectIdent(input.slug, input.projectName);
  const namespace = normalizeNamespace(input.namespace);
  const stackText = input.stack?.length ? input.stack.join("\u3001") : void 0;
  const name = input.projectName.trim() || "\u672A\u547D\u540D\u9879\u76EE";
  const make = (role, suffix, repoName, description) => {
    const path11 = `${ident}-${suffix}`;
    return {
      role,
      name: repoName,
      path: path11,
      fullPath: `${namespace}/${path11}`,
      description,
      ...stackText ? { stack: stackText } : {}
    };
  };
  if (productType === "desktop") {
    return [
      make(
        "app",
        "desktop",
        `${name} \u684C\u9762\u7AEF`,
        stackText ? `\u684C\u9762\u7AEF\u5E94\u7528\uFF08${stackText}\uFF09` : "\u684C\u9762\u7AEF\u5E94\u7528\uFF08Electron + Vue \u6216\u540C\u7C7B\u684C\u9762\u65B9\u6848\uFF09"
      )
    ];
  }
  const frontSuffix = productType === "mini_program" ? "mp" : "web";
  const frontName = productType === "mini_program" ? `${name} \u5C0F\u7A0B\u5E8F` : productType === "internal" ? `${name} \u5185\u90E8\u7CFB\u7EDF` : `${name} \u7F51\u9875\u7AEF`;
  const frontDescription = productType === "mini_program" ? stackText ? `\u5C0F\u7A0B\u5E8F\u7AEF\uFF08${stackText}\uFF09` : "\u5C0F\u7A0B\u5E8F\u7AEF\uFF08uni-app + Vue 3\uFF09" : productType === "internal" ? stackText ? `\u5185\u90E8\u5DE5\u5177\u754C\u9762\uFF08${stackText}\uFF09` : "\u5185\u90E8\u5DE5\u5177\u754C\u9762\uFF08Vue 3\uFF09" : stackText ? `\u7F51\u9875\u540E\u53F0\u754C\u9762\uFF08${stackText}\uFF09` : "\u7F51\u9875\u540E\u53F0\u754C\u9762\uFF08Vue 3\uFF09";
  return [
    make("frontend", frontSuffix, frontName, frontDescription),
    make(
      "backend",
      "server",
      `${name} \u670D\u52A1\u7AEF`,
      stackText ? `\u670D\u52A1\u7AEF\u63A5\u53E3\u4E0E\u6570\u636E\uFF08${stackText}\uFF09` : "\u670D\u52A1\u7AEF\u63A5\u53E3\u4E0E\u6570\u636E\uFF08Node.js + PostgreSQL\uFF09"
    )
  ];
}
function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function packageName(path11) {
  return path11.toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "") || "flux-pm-app";
}
function buildScaffoldFiles(input) {
  const productType = normalizeProductType(input.productType) ?? "web";
  const name = input.projectName.trim() || "\u672A\u547D\u540D\u9879\u76EE";
  const safeName = escapeHtml(name);
  const pkgName = packageName(input.path);
  const stackText = input.stack?.length ? input.stack.join("\u3001") : void 0;
  const productLabel = PRODUCT_TYPE_LABELS[productType];
  if (input.role === "backend") {
    const stackDesc2 = stackText ?? "Node.js + TypeScript + Fastify + PostgreSQL";
    return {
      "README.md": `# ${name} \xB7 \u670D\u52A1\u7AEF

\u9879\u76EE\uFF1A${name}
\u4EA7\u54C1\u5F62\u6001\uFF1A${productLabel}
\u6280\u672F\u6808\uFF1A${stackDesc2}

\u8FD9\u662F\u81EA\u52A8\u751F\u6210\u7684\u521D\u59CB\u9AA8\u67B6\uFF0C\u53EA\u5305\u542B\u6700\u5C0F\u5165\u53E3\u4E0E\u5065\u5EB7\u68C0\u67E5\u8BF4\u660E\uFF0C\u540E\u7EED\u7531\u4EFB\u52A1\u9010\u6B65\u8865\u5145\u4E1A\u52A1\u529F\u80FD\u3002

## \u542F\u52A8\uFF08\u53C2\u8003\uFF09

1. \u590D\u5236 \`.env.example\` \u4E3A \`.env\` \u5E76\u586B\u5199\u672C\u5730\u914D\u7F6E
2. \u5B89\u88C5\u4F9D\u8D56\uFF1A\`npm install\`
3. \u5F00\u53D1\u542F\u52A8\uFF1A\`npm run dev\`
`,
      "package.json": `${JSON.stringify(
        {
          name: pkgName,
          version: "0.1.0",
          private: true,
          type: "module",
          scripts: {
            dev: "tsx watch src/index.ts",
            build: "tsc",
            start: "node dist/index.js"
          },
          dependencies: {
            fastify: "^5.0.0",
            pg: "^8.16.0"
          },
          devDependencies: {
            typescript: "^5.9.0",
            tsx: "^4.20.0",
            "@types/node": "^24.0.0",
            "@types/pg": "^8.15.0"
          }
        },
        null,
        2
      )}
`,
      "tsconfig.json": `${JSON.stringify(
        {
          compilerOptions: {
            target: "ES2023",
            module: "NodeNext",
            moduleResolution: "NodeNext",
            outDir: "dist",
            rootDir: "src",
            strict: true,
            esModuleInterop: true,
            skipLibCheck: true
          },
          include: ["src"]
        },
        null,
        2
      )}
`,
      "src/index.ts": `// ${name} \u670D\u52A1\u7AEF\u521D\u59CB\u5165\u53E3
// \u5F53\u524D\u53EA\u63D0\u4F9B\u5065\u5EB7\u68C0\u67E5\uFF0C\u5177\u4F53\u63A5\u53E3\u7531\u540E\u7EED\u4EFB\u52A1\u8865\u5145\u3002

const port = Number(process.env.PORT || 3000);

const server = {
  async listen() {
    console.log(\`${name} \u670D\u52A1\u7AEF\u5DF2\u5C31\u7EEA\uFF0C\u7AEF\u53E3 \${port}\`);
  },
};

void server.listen();

export { server };
`,
      ".env.example": `# ${name} \u670D\u52A1\u7AEF\u73AF\u5883\u53D8\u91CF\u5360\u4F4D\uFF08\u4E0D\u8981\u5199\u5165\u771F\u5B9E\u5BC6\u94A5\uFF09
PORT=3000
DATABASE_URL=postgres://user:password@127.0.0.1:5432/app
`,
      ".gitignore": "node_modules/\ndist/\n.env\n.env.local\n*.log\n"
    };
  }
  if (input.role === "app") {
    const stackDesc2 = stackText ?? "Electron + Vue 3 + TypeScript";
    return {
      "README.md": `# ${name} \xB7 \u684C\u9762\u7AEF

\u9879\u76EE\uFF1A${name}
\u4EA7\u54C1\u5F62\u6001\uFF1A${productLabel}
\u6280\u672F\u6808\uFF1A${stackDesc2}

\u8FD9\u662F\u81EA\u52A8\u751F\u6210\u7684\u684C\u9762\u7AEF\u521D\u59CB\u9AA8\u67B6\uFF0C\u540E\u7EED\u7531\u4EFB\u52A1\u9010\u6B65\u8865\u5145\u529F\u80FD\u3002

## \u542F\u52A8\uFF08\u53C2\u8003\uFF09

1. \`npm install\`
2. \`npm run dev\`
`,
      "package.json": `${JSON.stringify(
        {
          name: pkgName,
          version: "0.1.0",
          private: true,
          type: "module",
          scripts: {
            dev: "vite",
            build: "vite build",
            preview: "vite preview"
          },
          dependencies: {
            vue: "^3.5.0"
          },
          devDependencies: {
            vite: "^6.0.0",
            typescript: "^5.9.0",
            "@vitejs/plugin-vue": "^5.1.0"
          }
        },
        null,
        2
      )}
`,
      "index.html": `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeName}</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
      "src/main.ts": `import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');
`,
      "src/App.vue": `<template>
  <main>
    <h1>${safeName}</h1>
    <p>\u684C\u9762\u7AEF\u521D\u59CB\u9AA8\u67B6\u5DF2\u5C31\u7EEA\u3002</p>
  </main>
</template>
`,
      ".gitignore": "node_modules/\ndist/\n.env\n.env.local\n*.log\n"
    };
  }
  if (productType === "mini_program") {
    const stackDesc2 = stackText ?? "uni-app + Vue 3 + TypeScript";
    return {
      "README.md": `# ${name} \xB7 \u5C0F\u7A0B\u5E8F

\u9879\u76EE\uFF1A${name}
\u4EA7\u54C1\u5F62\u6001\uFF1A${productLabel}
\u6280\u672F\u6808\uFF1A${stackDesc2}

\u8FD9\u662F\u81EA\u52A8\u751F\u6210\u7684\u5C0F\u7A0B\u5E8F\u521D\u59CB\u9AA8\u67B6\uFF0C\u540E\u7EED\u7531\u4EFB\u52A1\u9010\u6B65\u8865\u5145\u9875\u9762\u4E0E\u63A5\u53E3\u3002
`,
      "package.json": `${JSON.stringify(
        {
          name: pkgName,
          version: "0.1.0",
          private: true,
          scripts: {
            dev: "uni",
            build: "uni build"
          },
          dependencies: {
            "@dcloudio/uni-app": "^3.0.0",
            vue: "^3.5.0"
          },
          devDependencies: {
            typescript: "^5.9.0"
          }
        },
        null,
        2
      )}
`,
      "src/main.ts": `import { createSSRApp } from 'vue';
import App from './App.vue';

export function createApp() {
  const app = createSSRApp(App);
  return { app };
}
`,
      "src/App.vue": `<script setup lang="ts">
// \u5C0F\u7A0B\u5E8F\u521D\u59CB\u9875\u9762\u58F3\uFF0C\u540E\u7EED\u6309\u4EFB\u52A1\u8865\u5145\u9875\u9762\u3002
</script>

<template>
  <view class="page">
    <text class="title">${safeName}</text>
    <text>\u5C0F\u7A0B\u5E8F\u521D\u59CB\u9AA8\u67B6\u5DF2\u5C31\u7EEA\u3002</text>
  </view>
</template>
`,
      "src/pages.json": `${JSON.stringify(
        {
          pages: [{ path: "pages/index/index", style: { navigationBarTitleText: name } }]
        },
        null,
        2
      )}
`,
      "src/manifest.json": `${JSON.stringify(
        {
          name,
          appid: "__UNI__FLUXPM",
          description: `${name} \u5C0F\u7A0B\u5E8F\u521D\u59CB\u9879\u76EE`,
          versionName: "0.1.0",
          versionCode: "1",
          "mp-weixin": { appid: "", setting: { urlCheck: false } }
        },
        null,
        2
      )}
`,
      ".gitignore": "node_modules/\ndist/\nunpackage/\n.env\n.env.local\n*.log\n"
    };
  }
  const stackDesc = stackText ?? "Vue 3 + Vite + TypeScript";
  return {
    "README.md": `# ${name} \xB7 ${input.role === "frontend" ? "\u7F51\u9875\u7AEF" : "\u5E94\u7528"}

\u9879\u76EE\uFF1A${name}
\u4EA7\u54C1\u5F62\u6001\uFF1A${productLabel}
\u6280\u672F\u6808\uFF1A${stackDesc}

\u8FD9\u662F\u81EA\u52A8\u751F\u6210\u7684\u521D\u59CB\u9AA8\u67B6\uFF0C\u540E\u7EED\u7531\u4EFB\u52A1\u9010\u6B65\u8865\u5145\u9875\u9762\u4E0E\u4EA4\u4E92\u3002

## \u542F\u52A8\uFF08\u53C2\u8003\uFF09

1. \`npm install\`
2. \`npm run dev\`
`,
    "package.json": `${JSON.stringify(
      {
        name: pkgName,
        version: "0.1.0",
        private: true,
        type: "module",
        scripts: {
          dev: "vite",
          build: "vite build",
          preview: "vite preview"
        },
        dependencies: {
          vue: "^3.5.0"
        },
        devDependencies: {
          vite: "^6.0.0",
          typescript: "^5.9.0",
          "@vitejs/plugin-vue": "^5.1.0",
          "vue-tsc": "^2.1.0"
        }
      },
      null,
      2
    )}
`,
    "index.html": `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeName}</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
    "vite.config.ts": `import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
});
`,
    "src/main.ts": `import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');
`,
    "src/App.vue": `<template>
  <main>
    <h1>${safeName}</h1>
    <p>\u521D\u59CB\u9AA8\u67B6\u5DF2\u5C31\u7EEA\uFF0C\u540E\u7EED\u7531\u4EFB\u52A1\u9010\u6B65\u8865\u5145\u529F\u80FD\u3002</p>
  </main>
</template>
`,
    ".gitignore": "node_modules/\ndist/\n.env\n.env.local\n*.log\n"
  };
}
var STEP_MESSAGES = {
  "program-find": "\u68C0\u67E5\u9879\u76EE\u7A7A\u95F4",
  "program-create": "\u51C6\u5907\u9879\u76EE\u7A7A\u95F4",
  "repo-find": "\u68C0\u67E5\u4EE3\u7801\u4ED3\u5E93",
  "repo-create": "\u521B\u5EFA\u4EE3\u7801\u4ED3\u5E93",
  "program-associate": "\u5173\u8054\u9879\u76EE\u7A7A\u95F4",
  "content-check": "\u68C0\u67E5\u521D\u59CB\u4EE3\u7801",
  "scaffold-push": "\u751F\u6210\u521D\u59CB\u4EE3\u7801",
  "issue-find": "\u68C0\u67E5\u7B2C\u4E00\u4EFD\u9700\u6C42\u6E05\u5355",
  "issue-create": "\u751F\u6210\u7B2C\u4E00\u4EFD\u9700\u6C42\u6E05\u5355"
};
function errorText(error) {
  if (error instanceof Error) return error.message;
  return String(error);
}
async function runStep(step, action, secrets, fn) {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof GiteeProvisionError) throw error;
    const reason = sanitizeSecretText(errorText(error), secrets).slice(0, 300);
    throw new GiteeProvisionError(step, `${action}\u65F6\u51FA\u4E86\u70B9\u95EE\u9898\uFF1A${reason || "\u8BF7\u7A0D\u540E\u91CD\u8BD5"}`);
  }
}
async function provisionProject(client, input, settings2, options = {}) {
  const secrets = options.secrets ?? [];
  const namespace = normalizeNamespace(settings2.namespace);
  const ident = normalizeProjectIdent(input.slug, input.projectName);
  const productType = normalizeProductType(input.productType) ?? "web";
  const repoSpecs = resolveProjectRepos({
    projectName: input.projectName,
    slug: ident,
    productType,
    namespace,
    stack: input.stack
  });
  const steps = [];
  const report = (step) => {
    const message = STEP_MESSAGES[step];
    if (!steps.includes(message)) steps.push(message);
    options.onStep?.(message);
  };
  report("program-find");
  let program = await runStep(
    "program-find",
    "\u68C0\u67E5\u9879\u76EE\u7A7A\u95F4",
    secrets,
    () => client.findProgram(ident)
  );
  let programCreated = false;
  if (!program) {
    report("program-create");
    program = await runStep(
      "program-create",
      "\u51C6\u5907\u9879\u76EE\u7A7A\u95F4",
      secrets,
      () => client.createProgram({
        name: input.projectName,
        ident,
        description: input.description || `${input.projectName} \u9879\u76EE`
      })
    );
    programCreated = true;
  }
  if (!program || !program.id) {
    throw new GiteeProvisionError("program-create", "\u51C6\u5907\u9879\u76EE\u7A7A\u95F4\u65F6\u6CA1\u6709\u62FF\u5230\u6709\u6548\u7F16\u53F7\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
  }
  const ensuredProgram = program;
  const provisionedRepos = [];
  const createdRepos = [];
  let pushedFiles = 0;
  for (const spec of repoSpecs) {
    report("repo-find");
    let repo = await runStep(
      "repo-find",
      `\u68C0\u67E5\u4EE3\u7801\u4ED3\u5E93 ${spec.path}`,
      secrets,
      () => client.findRepo(spec.fullPath)
    );
    let repoCreated = false;
    if (!repo) {
      report("repo-create");
      repo = await runStep(
        "repo-create",
        `\u521B\u5EFA\u4EE3\u7801\u4ED3\u5E93 ${spec.path}`,
        secrets,
        () => client.createRepo({
          role: spec.role,
          name: spec.name,
          path: spec.path,
          fullPath: spec.fullPath,
          description: spec.description,
          ...spec.stack ? { stack: spec.stack } : {},
          programId: ensuredProgram.id
        })
      );
      repoCreated = true;
    }
    if (!repo || !repo.id) {
      throw new GiteeProvisionError("repo-create", `\u521B\u5EFA\u4EE3\u7801\u4ED3\u5E93 ${spec.path} \u65F6\u6CA1\u6709\u62FF\u5230\u6709\u6548\u7F16\u53F7\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5`);
    }
    if (repoCreated) createdRepos.push(spec.path);
    try {
      await client.associateRepoToProgram(ensuredProgram.id, repo.id);
    } catch (error) {
      options.onStep?.(
        `\u9879\u76EE\u7A7A\u95F4\u5173\u8054\u63D0\u793A\uFF1A${sanitizeSecretText(errorText(error), secrets).slice(0, 120)}`
      );
    }
    const repoForScaffold = {
      ...repo,
      role: spec.role,
      name: spec.name,
      path: spec.path,
      fullPath: spec.fullPath
    };
    report("content-check");
    const hasContent = await runStep(
      "content-check",
      `\u68C0\u67E5\u4ED3\u5E93 ${spec.path} \u7684\u521D\u59CB\u4EE3\u7801`,
      secrets,
      () => client.repoHasContent(repoForScaffold)
    );
    if (!hasContent) {
      report("scaffold-push");
      const files = buildScaffoldFiles({
        projectName: input.projectName,
        role: spec.role,
        path: spec.path,
        productType,
        stack: input.stack
      });
      const pushResult = await runStep(
        "scaffold-push",
        `\u4E3A\u4ED3\u5E93 ${spec.path} \u751F\u6210\u521D\u59CB\u4EE3\u7801`,
        secrets,
        () => client.pushScaffold(repoForScaffold, files)
      );
      pushedFiles += pushResult.pushedFiles;
      repoForScaffold.lastPushAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    provisionedRepos.push({
      ...repoForScaffold,
      role: spec.role,
      description: spec.description,
      ...spec.stack ? { stack: spec.stack } : {}
    });
  }
  const issueTitle = (input.initialRequirement?.title || `\u9879\u76EE\u521D\u59CB\u9700\u6C42\uFF1A${input.projectName}`).slice(0, 200);
  const issueBody = input.initialRequirement?.body || `\u9879\u76EE\uFF1A${input.projectName}
\u4EA7\u54C1\u5F62\u6001\uFF1A${productType}

\u8BF7\u8865\u5145\u5E76\u786E\u8BA4\u9879\u76EE\u7684\u7B2C\u4E00\u4E2A\u9700\u6C42\u3002`;
  report("issue-find");
  let issue = await runStep(
    "issue-find",
    "\u68C0\u67E5\u7B2C\u4E00\u4EFD\u9700\u6C42\u6E05\u5355",
    secrets,
    () => client.findIssue(ensuredProgram.id, issueTitle)
  );
  let issueCreated = false;
  if (!issue) {
    report("issue-create");
    issue = await runStep(
      "issue-create",
      "\u751F\u6210\u7B2C\u4E00\u4EFD\u9700\u6C42\u6E05\u5355",
      secrets,
      () => client.createIssue({
        programId: ensuredProgram.id,
        title: issueTitle,
        body: issueBody,
        ...settings2.reqTypeId ? { issueTypeId: settings2.reqTypeId } : {},
        ...settings2.designReviewStateId ? { issueStateId: settings2.designReviewStateId } : {},
        ...settings2.ownerId ? { assigneeId: settings2.ownerId } : {}
      })
    );
    issueCreated = true;
  }
  const alreadyProvisioned = !programCreated && createdRepos.length === 0 && pushedFiles === 0 && !issueCreated;
  return {
    programId: ensuredProgram.id,
    programIdent: ensuredProgram.ident,
    repos: provisionedRepos,
    issue: issue ?? null,
    pushedFiles,
    steps,
    created: {
      program: programCreated,
      repos: createdRepos,
      issue: issueCreated
    },
    alreadyProvisioned
  };
}
async function ensurePullRequest(client, input) {
  const existing = await client.findPullRequest({
    repoFullPath: input.repoFullPath,
    ...input.repoId ? { repoId: input.repoId } : {},
    head: input.head,
    base: input.base
  });
  if (existing) {
    let updated = null;
    try {
      updated = await client.updatePullRequest({
        repoFullPath: input.repoFullPath,
        ...input.repoId ? { repoId: input.repoId } : {},
        ...existing.id ? { id: existing.id } : {},
        number: existing.number,
        head: input.head,
        base: input.base,
        title: input.title,
        body: input.body
      });
    } catch {
      updated = null;
    }
    return {
      pr: updated ?? existing,
      created: false,
      updated: Boolean(updated),
      reused: true
    };
  }
  const pr = await client.createPullRequest(input);
  return { pr, created: true, updated: false, reused: false };
}
var FakeGiteeClient = class {
  namespace;
  calls = [];
  programs;
  repos;
  files = /* @__PURE__ */ new Map();
  issues;
  pullRequests;
  associations = /* @__PURE__ */ new Set();
  failures = /* @__PURE__ */ new Map();
  seq = 0;
  prSeq = 0;
  constructor(options = {}) {
    this.namespace = (options.namespace ?? "flux-pm-test").replace(/^\/+|\/+$/g, "");
    this.programs = (options.programs ?? []).map((program) => ({ ...program }));
    this.repos = (options.repos ?? []).map((repo) => ({ ...repo }));
    this.issues = (options.issues ?? []).map((issue) => ({ ...issue }));
    this.pullRequests = (options.pullRequests ?? []).map((pr) => ({ ...pr }));
    this.prSeq = this.pullRequests.reduce((max, pr) => Math.max(max, pr.number || 0), 0);
    for (const [fullPath, entries] of Object.entries(options.files ?? {})) {
      this.files.set(fullPath, new Map(Object.entries(entries)));
    }
    if (options.failOnce) {
      for (const [step, spec] of Object.entries(options.failOnce)) {
        if (!spec) continue;
        const normalized = typeof spec === "string" ? { message: spec, times: 1 } : spec;
        this.failNext(step, normalized.message ?? "\u6A21\u62DF\u5931\u8D25", normalized.times ?? 1);
      }
    }
  }
  /** 让指定步骤接下来失败 times 次（默认 1 次），之后自动恢复。 */
  failNext(step, message = "\u6A21\u62DF\u5931\u8D25", times = 1) {
    this.failures.set(step, { message, remaining: Math.max(1, Math.trunc(times)) });
  }
  failAlways(step, message = "\u6A21\u62DF\u5931\u8D25") {
    this.failures.set(step, { message, remaining: Number.POSITIVE_INFINITY });
  }
  clearFailures() {
    this.failures.clear();
  }
  async before(step, target) {
    const call = { step, ...target !== void 0 ? { target } : {} };
    this.calls.push(call);
    const failure = this.failures.get(step);
    if (!failure) return;
    if (failure.remaining > 0) {
      if (Number.isFinite(failure.remaining)) {
        failure.remaining -= 1;
        if (failure.remaining <= 0) this.failures.delete(step);
      }
      call.failed = true;
      throw new Error(failure.message);
    }
  }
  nextId(prefix) {
    this.seq += 1;
    return `${prefix}-${this.seq}`;
  }
  async findProgram(ident) {
    await this.before("findProgram", ident);
    const key = ident.toLowerCase();
    return this.programs.find((program) => program.ident.toLowerCase() === key) ?? null;
  }
  async createProgram(input) {
    await this.before("createProgram", input.ident);
    const existing = this.programs.find(
      (program2) => program2.ident.toLowerCase() === input.ident.toLowerCase()
    );
    if (existing) return existing;
    const program = {
      id: this.nextId("program"),
      ident: input.ident,
      name: input.name,
      description: input.description
    };
    this.programs.push(program);
    return program;
  }
  async findRepo(fullPath) {
    await this.before("findRepo", fullPath);
    const key = fullPath.toLowerCase();
    return this.repos.find(
      (repo) => repo.fullPath.toLowerCase() === key || `${this.namespace}/${repo.path}`.toLowerCase() === key
    ) ?? null;
  }
  async createRepo(input) {
    await this.before("createRepo", input.fullPath);
    const existing = this.repos.find(
      (repo2) => repo2.fullPath.toLowerCase() === input.fullPath.toLowerCase()
    );
    if (existing) {
      if (!existing.role) existing.role = input.role;
      return existing;
    }
    const fullPath = input.fullPath || `${this.namespace}/${input.path}`;
    const repo = {
      id: this.nextId("repo"),
      role: input.role,
      name: input.name,
      path: input.path,
      fullPath,
      cloneUrl: `https://gitee.com/${fullPath}.git`,
      webUrl: `https://gitee.com/${fullPath}`,
      lastPushAt: null
    };
    this.repos.push(repo);
    return repo;
  }
  async associateRepoToProgram(programId, repoId) {
    await this.before("associateRepo", `${programId}:${repoId}`);
    this.associations.add(`${programId}:${repoId}`);
  }
  async repoHasContent(repo) {
    await this.before("repoHasContent", repo.fullPath);
    const entries = this.files.get(repo.fullPath);
    if (entries && entries.size > 0) return true;
    return Boolean(repo.lastPushAt);
  }
  async pushScaffold(repo, files) {
    await this.before("pushScaffold", repo.fullPath);
    let entries = this.files.get(repo.fullPath);
    if (!entries) {
      entries = /* @__PURE__ */ new Map();
      this.files.set(repo.fullPath, entries);
    }
    let pushedFiles = 0;
    let skippedFiles = 0;
    const allPaths = Object.keys(files);
    for (const [path11, content] of Object.entries(files)) {
      if (entries.has(path11)) {
        skippedFiles += 1;
        continue;
      }
      entries.set(path11, content);
      pushedFiles += 1;
    }
    if (pushedFiles > 0) {
      const target = this.repos.find((item) => item.fullPath === repo.fullPath);
      if (target) target.lastPushAt = (/* @__PURE__ */ new Date()).toISOString();
      repo.lastPushAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    return {
      pushedFiles,
      skippedFiles,
      totalFiles: allPaths.length,
      skipped: pushedFiles === 0
    };
  }
  async findIssue(programId, title) {
    await this.before("findIssue", title);
    return this.issues.find(
      (issue) => issue.title === title && (!issue.programId || issue.programId === programId)
    ) ?? null;
  }
  async createIssue(input) {
    await this.before("createIssue", input.title);
    const existing = this.issues.find(
      (issue2) => issue2.title === input.title && issue2.programId === input.programId
    );
    if (existing) return existing;
    const id = this.nextId("issue");
    const issue = {
      id,
      ident: `I${id.split("-")[1] ?? id}`,
      title: input.title,
      programId: input.programId
    };
    this.issues.push(issue);
    return issue;
  }
  isOpenState(state) {
    return state === "opened" || state === "open" || state === "";
  }
  async findPullRequest(input) {
    await this.before("findPullRequest", `${input.repoFullPath}#${input.head}->${input.base}`);
    const repoKey = input.repoFullPath.toLowerCase();
    const found = this.pullRequests.find(
      (pr) => pr.repoFullPath.toLowerCase() === repoKey && pr.head === input.head && pr.base === input.base && this.isOpenState(pr.state)
    );
    return found ? { ...found } : null;
  }
  async createPullRequest(input) {
    await this.before("createPullRequest", `${input.repoFullPath}#${input.head}->${input.base}`);
    const repoKey = input.repoFullPath.toLowerCase();
    const existing = this.pullRequests.find(
      (pr2) => pr2.repoFullPath.toLowerCase() === repoKey && pr2.head === input.head && pr2.base === input.base && this.isOpenState(pr2.state)
    );
    if (existing) {
      existing.title = input.title;
      existing.body = input.body;
      return { ...existing };
    }
    this.prSeq += 1;
    const number = this.prSeq;
    const pr = {
      id: this.nextId("pull"),
      number,
      url: `https://gitee.com/${input.repoFullPath}/pulls/${number}`,
      state: "opened",
      title: input.title,
      body: input.body,
      head: input.head,
      base: input.base,
      repoFullPath: input.repoFullPath
    };
    this.pullRequests.push(pr);
    return { ...pr };
  }
  async updatePullRequest(input) {
    await this.before(
      "updatePullRequest",
      `${input.repoFullPath}#${input.id ?? input.number ?? ""}`
    );
    const repoKey = input.repoFullPath.toLowerCase();
    const target = this.pullRequests.find(
      (pr) => pr.repoFullPath.toLowerCase() === repoKey && (input.id !== void 0 && pr.id === input.id || input.number !== void 0 && pr.number === input.number)
    );
    if (!target) return null;
    target.title = input.title;
    target.body = input.body;
    return { ...target };
  }
  /** 测试辅助：导出当前内存状态（浅拷贝）。 */
  getState() {
    const files = {};
    for (const [fullPath, entries] of this.files.entries()) {
      files[fullPath] = Object.fromEntries(entries.entries());
    }
    return {
      programs: this.programs.map((program) => ({ ...program })),
      repos: this.repos.map((repo) => ({ ...repo })),
      files,
      issues: this.issues.map((issue) => ({ ...issue })),
      pullRequests: this.pullRequests.map((pr) => ({ ...pr })),
      associations: [...this.associations]
    };
  }
};
function asRecord(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value;
  }
  return null;
}
function errorText2(error) {
  if (error instanceof Error) return error.message;
  return String(error);
}
function unwrapObject(payload) {
  const record = asRecord(payload);
  if (!record) return {};
  const nested = asRecord(record.data);
  if (nested && nested.id !== void 0) return nested;
  return record;
}
function numericId(value) {
  if (!value) return void 0;
  return /^\d+$/.test(value) ? Number(value) : value;
}
function stringField(record, ...keys) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}
function branchField(value) {
  if (typeof value === "string") return value.trim();
  const record = asRecord(value);
  if (!record) return "";
  return stringField(record, "branch", "name");
}
function runGit(gitBinary, args, options) {
  return new Promise((resolve, reject) => {
    execFile(
      gitBinary,
      args,
      {
        cwd: options.cwd,
        env: options.env,
        timeout: 12e4,
        maxBuffer: 10 * 1024 * 1024,
        windowsHide: true
      },
      (error, stdout, stderr) => {
        if (error) {
          const detail = `${error.message}${stderr ? ` ${String(stderr)}` : ""}`;
          reject(new Error(detail));
          return;
        }
        resolve({ stdout: String(stdout), stderr: String(stderr) });
      }
    );
  });
}
var GITEE_USER_AGENT = "mcp-gitee-ent 0.2.3";
var HttpGiteeClient = class {
  config;
  fetchImpl;
  gitBinary;
  apiBase;
  constructor(config, options = {}) {
    this.config = config;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.gitBinary = options.gitBinary ?? "git";
    this.apiBase = config.apiBase.replace(/\/+$/, "");
  }
  get enterpriseId() {
    return encodeURIComponent(this.config.enterpriseId);
  }
  async request(method, apiPath, body) {
    let response;
    try {
      response = await this.fetchImpl(`${this.apiBase}${apiPath}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.config.token}`,
          "User-Agent": GITEE_USER_AGENT,
          "Content-Type": "application/json"
        },
        ...body === void 0 ? {} : { body: JSON.stringify(body) }
      });
    } catch (error) {
      const reason = sanitizeSecretText(errorText2(error), [this.config.token]).slice(0, 200);
      throw new Error(`\u8FDE\u63A5\u4EE3\u7801\u4ED3\u5E93\u670D\u52A1\u5931\u8D25\uFF1A${reason}`);
    }
    const text2 = await response.text();
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error(`\u4EE3\u7801\u4ED3\u5E93\u670D\u52A1\u8BA4\u8BC1\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\u68C0\u67E5\u914D\u7F6E`);
      }
      const detail = sanitizeSecretText(text2, [this.config.token]).slice(0, 200);
      throw new Error(`\u4EE3\u7801\u4ED3\u5E93\u670D\u52A1\u8FD4\u56DE\u9519\u8BEF\uFF08HTTP ${response.status}\uFF09\uFF1A${detail}`);
    }
    if (!text2.trim()) return {};
    try {
      return JSON.parse(text2);
    } catch {
      return {};
    }
  }
  async listCollection(collectionPath, query = {}) {
    const out = [];
    for (let page = 1; page <= 20; page += 1) {
      const params = new URLSearchParams({ per_page: "100", page: String(page), ...query });
      const payload = await this.request("GET", `${collectionPath}?${params.toString()}`);
      const record = asRecord(payload);
      const dataRaw = Array.isArray(payload) ? payload : record?.data;
      const data = Array.isArray(dataRaw) ? dataRaw : [];
      for (const item of data) {
        const row = asRecord(item);
        if (row) out.push(row);
      }
      if (data.length < 100) break;
      const total = Number(record?.total_count ?? 0);
      if (Number.isFinite(total) && total > 0 && out.length >= total) break;
    }
    return out;
  }
  mapRepo(row, fallbackFullPath) {
    const repoPath = stringField(row, "path", "name");
    const fullPath = stringField(row, "path_with_namespace", "full_path") || fallbackFullPath || `${this.config.namespace}/${repoPath}`;
    const idRaw = row.id;
    return {
      id: typeof idRaw === "number" ? String(idRaw) : stringField(row, "id"),
      name: stringField(row, "name") || repoPath,
      path: repoPath,
      fullPath,
      cloneUrl: `https://gitee.com/${fullPath}.git`,
      webUrl: `https://gitee.com/${fullPath}`,
      lastPushAt: typeof row.last_push_at === "string" && row.last_push_at.trim() ? row.last_push_at.trim() : null
    };
  }
  mapIssue(row, fallbackTitle) {
    const ident = stringField(row, "ident");
    const programId = stringField(row, "program_id");
    return {
      id: stringField(row, "id"),
      ...ident ? { ident } : {},
      title: stringField(row, "title") || fallbackTitle || "",
      ...programId ? { programId } : {}
    };
  }
  async findProgram(ident) {
    const rows = await this.listCollection(`/${this.enterpriseId}/programs`);
    const key = ident.toLowerCase();
    const row = rows.find(
      (item) => stringField(item, "ident", "path").toLowerCase() === key
    );
    if (!row) return null;
    return {
      id: stringField(row, "id"),
      ident: stringField(row, "ident") || ident,
      name: stringField(row, "name"),
      description: stringField(row, "description")
    };
  }
  async createProgram(input) {
    const payload = await this.request("POST", `/${this.enterpriseId}/programs`, {
      name: input.name,
      ident: input.ident,
      description: input.description,
      category: "scrum",
      ...this.config.ownerId ? { assignee_id: numericId(this.config.ownerId) } : {},
      status: 0
    });
    const row = unwrapObject(payload);
    const id = stringField(row, "id");
    if (!id) throw new Error("\u521B\u5EFA\u9879\u76EE\u7A7A\u95F4\u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u7F16\u53F7");
    return {
      id,
      ident: stringField(row, "ident") || input.ident,
      name: stringField(row, "name") || input.name,
      description: stringField(row, "description") || input.description
    };
  }
  async findRepo(fullPath) {
    const rows = await this.listCollection(`/${this.enterpriseId}/projects`);
    const key = fullPath.toLowerCase();
    const row = rows.find((item) => {
      const itemFull = stringField(item, "path_with_namespace", "full_path").toLowerCase();
      const itemPath = stringField(item, "path").toLowerCase();
      return itemFull === key || `${this.config.namespace}/${itemPath}`.toLowerCase() === key;
    });
    return row ? this.mapRepo(row, fullPath) : null;
  }
  async createRepo(input) {
    const payload = await this.request("POST", `/${this.enterpriseId}/projects`, {
      project: {
        name: input.name,
        namespace_path: this.config.namespace,
        path: input.path,
        description: input.description,
        public: 0,
        outsourced: 0,
        program_ids: String(input.programId)
      },
      readme: 0
    });
    const row = unwrapObject(payload);
    const id = stringField(row, "id");
    if (!id) throw new Error(`\u521B\u5EFA\u4ED3\u5E93 ${input.path} \u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u7F16\u53F7`);
    const mapped = this.mapRepo(row, input.fullPath);
    return {
      ...mapped,
      id,
      role: input.role,
      name: stringField(row, "name") || input.name,
      path: stringField(row, "path") || input.path,
      fullPath: stringField(row, "path_with_namespace", "full_path") || input.fullPath
    };
  }
  async associateRepoToProgram(programId, repoId) {
    await this.request("POST", `/${this.enterpriseId}/programs/${encodeURIComponent(programId)}/projects`, {
      add_project_ids: String(repoId)
    });
  }
  async repoHasContent(repo) {
    return Boolean(repo.lastPushAt);
  }
  async pushScaffold(repo, files) {
    const totalFiles = Object.keys(files).length;
    if (repo.lastPushAt) {
      return { pushedFiles: 0, skippedFiles: totalFiles, totalFiles, skipped: true };
    }
    const tempDir = await fs2.mkdtemp(path2.join(os.tmpdir(), "flux-pm-scaffold-"));
    const secrets = [this.config.token];
    try {
      const root = path2.resolve(tempDir);
      for (const [relativePath, content] of Object.entries(files)) {
        const normalized = relativePath.replace(/\\/g, "/");
        if (normalized.startsWith("/") || normalized.includes("..") || /^[a-zA-Z]:/.test(normalized)) {
          throw new Error(`\u9AA8\u67B6\u6587\u4EF6\u8DEF\u5F84\u4E0D\u5408\u6CD5\uFF1A${relativePath}`);
        }
        const target = path2.resolve(root, normalized);
        if (!target.startsWith(root + path2.sep) && target !== root) {
          throw new Error(`\u9AA8\u67B6\u6587\u4EF6\u8DEF\u5F84\u4E0D\u5408\u6CD5\uFF1A${relativePath}`);
        }
        await fs2.mkdir(path2.dirname(target), { recursive: true });
        await fs2.writeFile(target, content, "utf8");
      }
      const env = {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        GIT_ASKPASS: process.env.GIT_ASKPASS || "echo"
      };
      const git = (args) => runGit(this.gitBinary, args, { cwd: root, env });
      await git(["init", "-b", "master"]);
      await git(["config", "user.email", "flux-ai@local"]);
      await git(["config", "user.name", "flux-ai"]);
      await git(["add", "-A"]);
      await git(["commit", "-m", "chore: \u521D\u59CB\u5316\u9879\u76EE\u9AA8\u67B6"]);
      const encodedPath = repo.fullPath.split("/").map((segment) => encodeURIComponent(segment)).join("/");
      const remoteUrl = `https://oauth2:${encodeURIComponent(this.config.token)}@gitee.com/${encodedPath}.git`;
      await git(["remote", "add", "origin", remoteUrl]);
      await git(["push", "-u", "origin", "master"]);
      return { pushedFiles: totalFiles, skippedFiles: 0, totalFiles };
    } catch (error) {
      const reason = sanitizeSecretText(errorText2(error), secrets).slice(0, 300);
      throw new Error(`\u63A8\u9001\u521D\u59CB\u4EE3\u7801\u5931\u8D25\uFF1A${reason}`);
    } finally {
      await fs2.rm(tempDir, { recursive: true, force: true }).catch(() => {
      });
    }
  }
  async findIssue(programId, title) {
    const rows = await this.listCollection(`/${this.enterpriseId}/issues`, {
      program_id: programId
    });
    const row = rows.find((item) => stringField(item, "title") === title);
    return row ? this.mapIssue(row, title) : null;
  }
  async createIssue(input) {
    const payload = await this.request("POST", `/${this.enterpriseId}/issues`, {
      title: input.title,
      description: input.body,
      program_id: numericId(input.programId),
      priority: 2,
      ...input.issueTypeId ? { issue_type_id: numericId(input.issueTypeId) } : {},
      ...input.issueStateId ? { issue_state_id: numericId(input.issueStateId) } : {},
      ...input.assigneeId ? { assignee_id: numericId(input.assigneeId) } : {}
    });
    const row = unwrapObject(payload);
    const id = stringField(row, "id");
    if (!id) throw new Error("\u521B\u5EFA\u521D\u59CB\u9700\u6C42 Issue \u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u7F16\u53F7");
    const issue = this.mapIssue(row, input.title);
    issue.id = id;
    issue.programId = issue.programId || input.programId;
    if (input.issueStateId) {
      try {
        await this.request(
          "PUT",
          `/${this.enterpriseId}/issues/${encodeURIComponent(id)}`,
          { issue_state_id: numericId(input.issueStateId) }
        );
      } catch {
      }
    }
    return issue;
  }
  // ---------- 阶段 4A：PR 查询/创建/更新 ----------
  // 真实只读核对（2026-12-27）：企业 API `GET /{enterprise_id}/pull_requests?project_id=...`
  // 返回 `{ total_count, data: [{ id, iid, title, state, project_id, source_branch: { branch }, target_branch: { branch } }] }`；
  // 支持 `state=opened|merged|closed`、`project_id`、`source_branch` 查询。
  // 仓库级 OpenAPI v5 `/repos/{owner}/{repo}/pulls` 对本企业 token 返回 401 "Access token is wrong type"；
  // 企业 `/{eid}/pulls` 与 `/{eid}/pull_requests/:id` 详情路径 404；查询统一走企业 `pull_requests` 列表端点。
  // 真实写核对（2026-12-27，测试仓库 flux-pm-0ghp2-web）：
  // - 创建：`POST /{eid}/projects/{urlencoded_repo_full_path}/pull_requests?qt=path`，
  //   请求体 `{ source_branch, target_branch, title, body, draft }` 返回 201 与完整 PR（含 id/iid/state）；
  //   企业级 `POST /{eid}/pull_requests` 返回 405 Not Allowed；
  // - 更新：`PUT /{eid}/projects/{urlencoded_repo_full_path}/pull_requests/{pr_id}?qt=path`，
  //   请求体 `{ title, body }` 返回 200 与更新后的 PR；路径里必须用 PR 的 `id`（数字主键），
  //   用 `iid` 会返回 404「未找到Pull Request」；企业级 `PUT /{eid}/pull_requests/{id}` 返回 404。
  async resolveRepoProjectId(repoFullPath, repoId) {
    const inline = repoId?.trim();
    if (inline) return inline;
    const repo = await this.findRepo(repoFullPath);
    if (!repo || !repo.id) {
      throw new Error(`\u6CA1\u6709\u627E\u5230\u4EE3\u7801\u4ED3\u5E93 ${repoFullPath}\uFF0C\u8BF7\u786E\u8BA4\u4ED3\u5E93\u5DF2\u7ECF\u521B\u5EFA\u5E76\u4E14\u8D26\u53F7\u6709\u6743\u9650`);
    }
    return repo.id;
  }
  translatePrError(repoFullPath, error) {
    const message = sanitizeSecretText(errorText2(error), [this.config.token]);
    if (/HTTP 404/.test(message)) {
      return new Error(
        `\u4EE3\u7801\u4ED3\u5E93\u6216\u5206\u652F\u4E0D\u5B58\u5728\uFF08HTTP 404\uFF0C\u4ED3\u5E93 ${repoFullPath}\uFF09\uFF0C\u8BF7\u786E\u8BA4\u4ED3\u5E93\u5DF2\u6709\u521D\u59CB\u63D0\u4EA4\u5E76\u5DF2\u63A8\u9001\u5206\u652F`
      );
    }
    if (/HTTP 403/.test(message)) {
      return new Error(
        `\u6CA1\u6709\u6743\u9650\u8BBF\u95EE\u4EE3\u7801\u4ED3\u5E93\u7684 PR\uFF08HTTP 403\uFF0C\u4ED3\u5E93 ${repoFullPath}\uFF09\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\u68C0\u67E5\u4ED3\u5E93\u6743\u9650`
      );
    }
    if (/认证失败|HTTP 401/.test(message)) {
      return new Error(`\u4EE3\u7801\u4ED3\u5E93\u670D\u52A1\u8BA4\u8BC1\u5931\u8D25\uFF0C\u8BF7\u7BA1\u7406\u5458\u68C0\u67E5\u4EE4\u724C\u914D\u7F6E\uFF08\u4ED3\u5E93 ${repoFullPath}\uFF09`);
    }
    return new Error(`\u4EE3\u7801\u4ED3\u5E93 PR \u64CD\u4F5C\u5931\u8D25\uFF08\u4ED3\u5E93 ${repoFullPath}\uFF09\uFF1A${message.slice(0, 200)}`);
  }
  mapPullRequest(row, repoFullPath, fallback) {
    const project = asRecord(row.project);
    const fullPath = stringField(row, "repo_full_path") || (project ? stringField(project, "path_with_namespace", "full_path") : "") || repoFullPath;
    const iidRaw = row.iid ?? row.number;
    const parsedNumber = typeof iidRaw === "number" ? Math.trunc(iidRaw) : Number.parseInt(stringField(row, "iid", "number"), 10);
    const number = Number.isFinite(parsedNumber) && parsedNumber > 0 ? parsedNumber : fallback?.number ?? 0;
    const id = stringField(row, "id");
    return {
      repoFullPath: fullPath || repoFullPath,
      ...id ? { id } : {},
      number,
      url: `https://gitee.com/${fullPath || repoFullPath}/pulls/${number}`,
      state: stringField(row, "state") || "opened",
      title: stringField(row, "title") || fallback?.title || "",
      ...stringField(row, "description", "body") ? { body: stringField(row, "description", "body") } : {},
      head: branchField(row.source_branch) || fallback?.head || "",
      base: branchField(row.target_branch) || fallback?.base || ""
    };
  }
  async findPullRequest(input) {
    try {
      const projectId = await this.resolveRepoProjectId(input.repoFullPath, input.repoId);
      const rows = await this.listCollection(`/${this.enterpriseId}/pull_requests`, {
        project_id: projectId,
        state: "opened",
        source_branch: input.head
      });
      const row = rows.find((item) => {
        const state = stringField(item, "state").toLowerCase();
        if (state && state !== "opened" && state !== "open") return false;
        return branchField(item.source_branch) === input.head && branchField(item.target_branch) === input.base;
      });
      return row ? this.mapPullRequest(row, input.repoFullPath) : null;
    } catch (error) {
      if (/没有找到代码仓库/.test(errorText2(error))) throw error;
      throw this.translatePrError(input.repoFullPath, error);
    }
  }
  async createPullRequest(input) {
    try {
      const repoPath = encodeURIComponent(input.repoFullPath);
      const payload = await this.request(
        "POST",
        `/${this.enterpriseId}/projects/${repoPath}/pull_requests?qt=path`,
        {
          source_branch: input.head,
          target_branch: input.base,
          title: input.title,
          body: input.body,
          draft: false
        }
      );
      const row = unwrapObject(payload);
      if (stringField(row, "iid", "number")) {
        return this.mapPullRequest(row, input.repoFullPath, {
          title: input.title,
          head: input.head,
          base: input.base
        });
      }
      const found = await this.findPullRequest({
        repoFullPath: input.repoFullPath,
        ...input.repoId ? { repoId: input.repoId } : {},
        head: input.head,
        base: input.base
      });
      if (found) return found;
      throw new Error(`\u521B\u5EFA PR \u540E\u6CA1\u6709\u62FF\u5230\u6709\u6548\u7F16\u53F7\uFF08\u4ED3\u5E93 ${input.repoFullPath}\uFF09`);
    } catch (error) {
      const message = errorText2(error);
      if (/创建 PR 后没有拿到有效编号/.test(message)) throw new Error(message);
      if (/没有找到代码仓库/.test(message)) throw error;
      throw this.translatePrError(input.repoFullPath, error);
    }
  }
  async updatePullRequest(input) {
    try {
      let prId = input.id?.trim() || "";
      let repoId = input.repoId?.trim();
      if (!prId) {
        if (input.number === void 0 && !input.head) return null;
        try {
          if (!repoId) repoId = await this.resolveRepoProjectId(input.repoFullPath);
          const rows = await this.listCollection(`/${this.enterpriseId}/pull_requests`, {
            project_id: repoId,
            state: "opened",
            ...input.head ? { source_branch: input.head } : {}
          });
          const row2 = rows.find((item) => {
            if (input.number !== void 0) {
              const iid = Number.parseInt(stringField(item, "iid", "number"), 10);
              if (Number.isFinite(iid) && iid === input.number) return true;
            }
            if (!input.head) return false;
            if (branchField(item.source_branch) !== input.head) return false;
            return !input.base || branchField(item.target_branch) === input.base;
          });
          prId = row2 ? stringField(row2, "id") : "";
        } catch {
          return null;
        }
      }
      if (!prId) return null;
      const repoPath = encodeURIComponent(input.repoFullPath);
      const payload = await this.request(
        "PUT",
        `/${this.enterpriseId}/projects/${repoPath}/pull_requests/${encodeURIComponent(prId)}?qt=path`,
        {
          title: input.title,
          body: input.body
        }
      );
      const row = unwrapObject(payload);
      if (stringField(row, "iid", "number")) {
        return this.mapPullRequest(row, input.repoFullPath, {
          title: input.title,
          head: input.head,
          base: input.base
        });
      }
      if (input.head && input.base) {
        return await this.findPullRequest({
          repoFullPath: input.repoFullPath,
          ...repoId ? { repoId } : {},
          head: input.head,
          base: input.base
        });
      }
      return null;
    } catch {
      return null;
    }
  }
};
function findRepoRoot(startDir = process.cwd()) {
  let current = path3.resolve(startDir);
  for (let i = 0; i < 12; i += 1) {
    if (fs3.existsSync(path3.join(current, "pnpm-workspace.yaml"))) {
      return current;
    }
    const parent = path3.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}
function loadEnvFiles(startDir = process.cwd()) {
  const root = findRepoRoot(startDir);
  const candidates = [];
  if (root) {
    candidates.push(path3.join(root, ".env.local"), path3.join(root, ".env"));
  }
  const cwd = path3.resolve(startDir);
  if (root !== cwd) {
    candidates.push(path3.join(cwd, ".env.local"), path3.join(cwd, ".env"));
  }
  const seen = /* @__PURE__ */ new Set();
  for (const file of candidates) {
    if (seen.has(file)) continue;
    seen.add(file);
    if (!fs3.existsSync(file)) continue;
    try {
      process.loadEnvFile(file);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`\u52A0\u8F7D\u73AF\u5883\u53D8\u91CF\u6587\u4EF6\u5931\u8D25\uFF1A${file}\uFF08${message}\uFF09`);
    }
  }
  return root;
}
var PermanentJobError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "PermanentJobError";
  }
};
var JobCanceledError = class extends Error {
  constructor(message = "\u4EFB\u52A1\u5DF2\u53D6\u6D88") {
    super(message);
    this.name = "JobCanceledError";
  }
};
var AgentConfigurationError = class extends PermanentJobError {
  constructor(message) {
    super(message);
    this.name = "AgentConfigurationError";
  }
};
var AgentCanceledError = class extends Error {
  constructor(message = "\u4EFB\u52A1\u5DF2\u53D6\u6D88") {
    super(message);
    this.name = "AgentCanceledError";
  }
};
var AgentTimeoutError = class extends Error {
  constructor(message = "AI \u6267\u884C\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5") {
    super(message);
    this.name = "AgentTimeoutError";
  }
};
function toToken(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function parseHeadlessEvents(text2) {
  let finalText = "";
  let usage = null;
  for (const line2 of String(text2 ?? "").split(/\r?\n/)) {
    const trimmed = line2.trim();
    if (!trimmed) continue;
    let event;
    try {
      event = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (!event || typeof event !== "object") continue;
    const record = event;
    if (record.type === "final" && typeof record.text === "string") {
      finalText = record.text;
    }
    const rawUsage = record.usage;
    if (rawUsage && typeof rawUsage === "object") {
      const u = rawUsage;
      if (!usage) usage = { input: 0, output: 0, total: 0 };
      const input = toToken(u.inputTokens ?? u.input_tokens);
      const output = toToken(u.outputTokens ?? u.output_tokens);
      usage.input += input;
      usage.output += output;
      usage.total += toToken(u.totalTokens ?? u.total_tokens) || input + output;
      const cache = toToken(u.cacheReadTokens ?? u.cacheReadInputTokens ?? u.cache_read_tokens);
      if (cache > 0) usage.cacheRead = (usage.cacheRead ?? 0) + cache;
    }
  }
  return { finalText, usage };
}
function extractJson(text2) {
  const s = String(text2 ?? "").trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence?.[1] ?? s;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
function clip(text2, max) {
  const normalized = String(text2 ?? "").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max)}\u2026`;
}
function buildTaskPrompt(input) {
  const techPlan = input.project.techPlan ? clip(JSON.stringify(input.project.techPlan), 2e3) : "\u672A\u63D0\u4F9B";
  const repoLines = input.repos.map((repo) => {
    const rel = repo.path || repo.repoFullPath.split("/").pop() || "repo";
    return `- \u4ED3\u5E93 ${repo.repoFullPath}\uFF08\u89D2\u8272\uFF1A${repo.role || "\u672A\u6807\u6CE8"}\uFF09\uFF1A\u76EE\u5F55 \`${rel}\`\uFF0C\u9ED8\u8BA4\u5206\u652F \`${repo.baseBranch}\`\uFF0C\u672C\u6B21\u5DE5\u4F5C\u5206\u652F \`${input.branchName}\``;
  });
  const lines = [
    "\u4F60\u662F\u4E00\u4E2A\u81EA\u52A8\u5F00\u53D1\u5DE5\u7A0B\u5E08\u3002\u8BF7\u5728\u5F53\u524D\u72EC\u7ACB\u5DE5\u4F5C\u533A\u4E2D\u5B8C\u6210\u4E0B\u9762\u7684\u5F00\u53D1\u4EFB\u52A1\uFF0C\u76F4\u63A5\u4FEE\u6539\u4EE3\u7801\u6587\u4EF6\u3002",
    "",
    "## \u4EFB\u52A1",
    `\u6807\u9898\uFF1A${input.task.title}`,
    "\u9A8C\u6536\u6807\u51C6\uFF1A",
    input.task.acceptance || "\u6309\u4EFB\u52A1\u6807\u9898\u5B8C\u6210\u6700\u5C0F\u53EF\u7528\u6539\u52A8\uFF0C\u5E76\u4FDD\u8BC1\u73B0\u6709\u529F\u80FD\u4E0D\u88AB\u7834\u574F\u3002",
    "",
    "## \u6240\u5C5E\u9700\u6C42",
    `\u6807\u9898\uFF1A${input.requirement.title}`,
    clip(input.requirement.body, 8e3) || "\uFF08\u65E0\u6B63\u6587\uFF09"
  ];
  if (input.module) {
    lines.push(
      "",
      "## \u6240\u5C5E\u9636\u6BB5",
      `\u9636\u6BB5\uFF1A${input.module.title}`,
      `\u76EE\u6807\uFF1A${input.module.goal || "\uFF08\u672A\u586B\u5199\uFF09"}`,
      `\u8303\u56F4\uFF1A${input.module.scope || "\uFF08\u672A\u586B\u5199\uFF09"}`
    );
  }
  lines.push(
    "",
    "## \u9879\u76EE\u4FE1\u606F",
    `\u9879\u76EE\uFF1A${input.project.name}`,
    `\u6280\u672F\u65B9\u6848\uFF1A${techPlan}`,
    "",
    "## \u76EE\u6807\u4ED3\u5E93\u4E0E\u5206\u652F",
    ...repoLines.length > 0 ? repoLines : ["- \u6CA1\u6709\u53EF\u7528\u7684\u4ED3\u5E93\u76EE\u5F55"],
    `\u5DE5\u4F5C\u533A\u6839\u76EE\u5F55\uFF1A${input.workspaceDir}`,
    "",
    "## \u6267\u884C\u8981\u6C42",
    "1. \u53EA\u5728\u4E0A\u9762\u5217\u51FA\u7684\u4ED3\u5E93\u76EE\u5F55\u5185\u4FEE\u6539\u6587\u4EF6\uFF0C\u4E0D\u8981\u8BBF\u95EE\u6216\u4FEE\u6539\u5DE5\u4F5C\u533A\u4EE5\u5916\u7684\u6587\u4EF6\u3002",
    "2. \u4E0D\u8981\u6267\u884C git commit / git push / \u521B\u5EFA\u5206\u652F\uFF0C\u63D0\u4EA4\u3001\u63A8\u9001\u548C\u521B\u5EFA PR \u7531\u7CFB\u7EDF\u7EDF\u4E00\u5B8C\u6210\u3002",
    "3. \u5C3D\u91CF\u8FD0\u884C\u4ED3\u5E93\u91CC\u5DF2\u6709\u7684\u6D4B\u8BD5\u6216\u6784\u5EFA\u547D\u4EE4\u9A8C\u8BC1\u6539\u52A8\uFF1B\u5982\u679C\u4ED3\u5E93\u6CA1\u6709\u6D4B\u8BD5\u811A\u672C\uFF0C\u53EF\u4E0D\u8FD0\u884C\u3002",
    "4. \u5B8C\u6210\u540E\uFF0C\u5728\u6700\u540E\u53EA\u8F93\u51FA\u4E00\u4E2A JSON \u5BF9\u8C61\uFF08\u4E0D\u8981\u8F93\u51FA\u5176\u4ED6\u89E3\u91CA\u6587\u5B57\uFF09\uFF0C\u683C\u5F0F\u5982\u4E0B\uFF1A",
    '{"summary":"\u4E2D\u6587\u4EBA\u8BDD\u53D8\u66F4\u8BF4\u660E","changedRepos":[{"repoFullPath":"\u547D\u540D\u7A7A\u95F4/\u4ED3\u5E93\u540D","summary":"\u8BE5\u4ED3\u5E93\u7684\u6539\u52A8\u8BF4\u660E"}],"testReport":{"command":"\u8FD0\u884C\u7684\u6D4B\u8BD5\u547D\u4EE4","passed":true,"output":"\u6D4B\u8BD5\u7ED3\u679C\u6458\u8981"}}',
    "\uFF08testReport \u4E3A\u53EF\u9009\u5B57\u6BB5\uFF1B\u7CFB\u7EDF\u4F1A\u5728\u5DE5\u4F5C\u533A\u518D\u6267\u884C\u4E00\u904D\u81EA\u52A8\u6D4B\u8BD5\u547D\u4EE4\u786E\u8BA4\u7ED3\u679C\u3002\uFF09"
  );
  if (input.feedback) {
    lines.push("", "## \u7528\u6237\u53CD\u9988\uFF08\u9000\u56DE\u91CD\u8DD1\uFF0C\u8BF7\u91CD\u70B9\u6309\u6B64\u8C03\u6574\uFF09", clip(input.feedback, 2e3));
  }
  if (input.previousResult?.summary) {
    lines.push(
      "",
      "## \u4E0A\u4E00\u8F6E\u7ED3\u679C",
      clip(input.previousResult.summary, 2e3),
      ...input.previousResult.prUrls?.length ? [`\u4E0A\u4E00\u8F6E PR\uFF1A${input.previousResult.prUrls.join("\u3001")}`] : []
    );
  }
  return lines.join("\n");
}
var DshHeadlessRunner = class {
  constructor(config, deps = {}) {
    this.config = config;
    this.spawnImpl = deps.spawnImpl ?? spawn;
  }
  name = "dsh";
  spawnImpl;
  async run(input) {
    const apiKey = this.config.apiKey?.trim() ?? "";
    if (!apiKey) {
      throw new AgentConfigurationError(
        "\u8FD8\u6CA1\u914D\u7F6E AI \u6267\u884C\u901A\u9053\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\u914D\u7F6E\u6A21\u578B\u901A\u9053\u540E\u518D\u8BD5\u3002"
      );
    }
    if (!this.config.bin?.trim()) {
      throw new AgentConfigurationError(
        "\u8FD8\u6CA1\u914D\u7F6E AI \u6267\u884C\u901A\u9053\uFF08\u7F3A\u5C11\u6267\u884C\u7A0B\u5E8F\uFF09\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\u3002"
      );
    }
    const prompt = buildTaskPrompt(input);
    const args = [
      this.config.bin,
      "--profile",
      this.config.profile || "headless",
      "--json",
      ...this.config.model ? ["--model", this.config.model] : [],
      prompt
    ];
    const nodeBinary = this.config.nodeBinary || process.execPath;
    const timeoutMs = this.config.timeoutMs;
    const sanitize = (text2) => sanitizeSecretText(text2, [apiKey]);
    input.onLog?.(
      sanitize(
        `\u8C03\u7528 AI \u6267\u884C\u901A\u9053\uFF08profile=${this.config.profile || "headless"}${this.config.model ? `\uFF0Cmodel=${this.config.model}` : ""}\uFF09`
      )
    );
    return await new Promise((resolve, reject) => {
      let settled = false;
      let child;
      try {
        child = this.spawnImpl(nodeBinary, args, {
          cwd: input.workspaceDir,
          env: {
            ...process.env,
            ...input.env ?? {},
            DEEPSEEK_API_KEY: apiKey,
            GIT_TERMINAL_PROMPT: "0"
          },
          windowsHide: true,
          stdio: ["ignore", "pipe", "pipe"]
        });
      } catch (error) {
        const reason = sanitize(error instanceof Error ? error.message : String(error)).slice(0, 200);
        reject(
          new AgentConfigurationError(
            `\u8FD8\u6CA1\u914D\u7F6E AI \u6267\u884C\u901A\u9053\uFF08\u6267\u884C\u7A0B\u5E8F\u65E0\u6CD5\u542F\u52A8\uFF09\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\u3002${reason ? `\uFF08${reason}\uFF09` : ""}`
          )
        );
        return;
      }
      let stdout = "";
      let stderr = "";
      let timer = null;
      const cleanup = () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        input.signal?.removeEventListener("abort", onAbort);
      };
      const settle = (fn) => {
        if (settled) return;
        settled = true;
        cleanup();
        fn();
      };
      const killChild = () => {
        try {
          child.kill();
        } catch {
        }
      };
      const onAbort = () => {
        killChild();
        settle(() => reject(new AgentCanceledError()));
      };
      if (input.signal?.aborted) {
        onAbort();
        return;
      }
      input.signal?.addEventListener("abort", onAbort, { once: true });
      timer = setTimeout(() => {
        killChild();
        settle(
          () => reject(
            new AgentTimeoutError(
              `AI \u6267\u884C\u8D85\u65F6\uFF08\u8D85\u8FC7 ${Math.max(1, Math.round(timeoutMs / 1e3))} \u79D2\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5`
            )
          )
        );
      }, timeoutMs);
      child.stdout?.on("data", (chunk) => {
        stdout += String(chunk);
        if (stdout.length > 4e6) stdout = stdout.slice(-2e6);
      });
      child.stderr?.on("data", (chunk) => {
        const text2 = String(chunk);
        stderr += text2;
        const clean = sanitize(text2).trim();
        if (clean) input.onLog?.(clip(clean, 500));
      });
      child.on("error", (error) => {
        const reason = sanitize(error.message).slice(0, 200);
        const isMissing = /ENOENT/i.test(reason);
        settle(
          () => reject(
            isMissing ? new AgentConfigurationError(
              "\u8FD8\u6CA1\u914D\u7F6E AI \u6267\u884C\u901A\u9053\uFF08\u627E\u4E0D\u5230\u6267\u884C\u7A0B\u5E8F\uFF09\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\u3002"
            ) : new Error(`AI \u6267\u884C\u901A\u9053\u65E0\u6CD5\u542F\u52A8\uFF1A${reason}`)
          )
        );
      });
      child.on("close", (code) => {
        if (settled) return;
        const parsed = parseHeadlessEvents(stdout);
        if (code !== 0) {
          const detail = sanitize(stderr || parsed.finalText || "").trim();
          settle(
            () => reject(
              new Error(
                `AI \u6267\u884C\u901A\u9053\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}\uFF09\uFF1A${clip(detail, 400) || "\u6CA1\u6709\u9519\u8BEF\u8BE6\u60C5"}`
              )
            )
          );
          return;
        }
        if (!parsed.finalText.trim()) {
          settle(() => reject(new Error("AI \u6267\u884C\u901A\u9053\u6CA1\u6709\u8FD4\u56DE\u7ED3\u679C\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5")));
          return;
        }
        const parsedJson = extractJson(parsed.finalText);
        const summaryRaw = parsedJson?.summary;
        const summary = typeof summaryRaw === "string" && summaryRaw.trim() ? sanitize(summaryRaw.trim()).slice(0, 4e3) : sanitize(parsed.finalText.trim()).slice(0, 4e3);
        const changedRaw = parsedJson?.changedRepos;
        const changedRepos = [];
        if (Array.isArray(changedRaw)) {
          for (const item of changedRaw) {
            if (!item || typeof item !== "object") continue;
            const record = item;
            const repoFullPath = typeof record.repoFullPath === "string" ? record.repoFullPath.trim() : "";
            if (!repoFullPath) continue;
            const repoSummary = typeof record.summary === "string" && record.summary.trim() ? sanitize(record.summary.trim()).slice(0, 1e3) : "\u6309\u4EFB\u52A1\u8981\u6C42\u66F4\u65B0\u4E86\u4EE3\u7801";
            changedRepos.push({ repoFullPath, summary: repoSummary });
          }
        }
        const tokens = parsed.usage ? { input: parsed.usage.input, output: parsed.usage.output, total: parsed.usage.total } : void 0;
        let testReport;
        const rawTest = parsedJson?.testReport;
        if (rawTest && typeof rawTest === "object" && !Array.isArray(rawTest)) {
          const record = rawTest;
          testReport = {
            command: typeof record.command === "string" ? sanitize(record.command.trim()).slice(0, 500) : "",
            passed: record.passed === true,
            ...typeof record.output === "string" ? { output: sanitize(record.output.trim()).slice(0, 2e3) } : {}
          };
        }
        settle(
          () => resolve({
            summary,
            changedRepos,
            ...testReport ? { testReport } : {},
            ...tokens ? { tokens } : {}
          })
        );
      });
    });
  }
};
var FAKE_TEST_FAIL_MARKER = ".flux-agent-fail-test";
var FAKE_DEFAULT_TEST_COMMAND = `node -e "process.exit(require('fs').existsSync('${FAKE_TEST_FAIL_MARKER}')?1:0)"`;
var FakeAgentRunner = class {
  name = "fake";
  mode;
  touchAll;
  failMessage;
  constructor(options = {}) {
    this.mode = options.mode ?? "success";
    this.touchAll = options.touchAll ?? false;
    this.failMessage = options.failMessage ?? "\u6A21\u62DF\u6267\u884C\u5931\u8D25\uFF1AAI \u6267\u884C\u901A\u9053\u4E34\u65F6\u51FA\u9519";
  }
  async run(input) {
    const log = (message) => input.onLog?.(message);
    const checkCanceled = () => {
      if (input.signal?.aborted) throw new AgentCanceledError();
    };
    log(`FakeAgentRunner \u5F00\u59CB\u5904\u7406\u4EFB\u52A1\uFF1A${input.task.title}`);
    checkCanceled();
    if (this.mode === "fail") {
      throw new Error(this.failMessage);
    }
    if (this.mode === "no-changes") {
      log("FakeAgentRunner \u6309\u8981\u6C42\u4E0D\u4EA7\u751F\u4EE3\u7801\u6539\u52A8");
      return {
        changedRepos: [],
        summary: `\u5DF2\u5B8C\u6210\u4EFB\u52A1\u300C${input.task.title}\u300D\u7684\u68C0\u67E5\uFF08\u6A21\u62DF\u65E0\u4EE3\u7801\u6539\u52A8\uFF09\u3002`
      };
    }
    const targets = this.touchAll ? input.repos : input.repos.slice(0, 1);
    if (targets.length === 0) {
      throw new Error("\u5DE5\u4F5C\u533A\u91CC\u6CA1\u6709\u53EF\u4FEE\u6539\u7684\u4EE3\u7801\u4ED3\u5E93");
    }
    const changedRepos = [];
    for (const repo of targets) {
      checkCanceled();
      const repoRoot = path4.resolve(repo.workspaceDir);
      const docsDir = path4.join(repoRoot, "docs");
      const target = path4.resolve(docsDir, "agent-change.md");
      if (!target.startsWith(repoRoot + path4.sep)) {
        throw new Error("\u76EE\u6807\u6587\u4EF6\u8DEF\u5F84\u8D85\u51FA\u5DE5\u4F5C\u533A\u8303\u56F4\uFF0C\u5DF2\u62D2\u7EDD\u5199\u5165");
      }
      const lines = [
        "# AI \u53D8\u66F4\u8BF4\u660E",
        "",
        `- \u4EFB\u52A1\uFF1A${input.task.title}`,
        `- \u4EFB\u52A1\u7F16\u53F7\uFF1A${input.task.id}`,
        `- \u9A8C\u6536\u6807\u51C6\uFF1A${input.task.acceptance || "\u6309\u4EFB\u52A1\u8981\u6C42\u5B8C\u6210"}`,
        `- \u5206\u652F\uFF1A${input.branchName}`,
        "- \u8BF4\u660E\uFF1A\u8FD9\u662F\u7531\u81EA\u52A8\u5316\u6267\u884C\u5668\u751F\u6210\u7684\u786E\u5B9A\u6027\u793A\u4F8B\u6539\u52A8\u3002"
      ];
      if (input.feedback) {
        lines.push("", "## \u7528\u6237\u53CD\u9988", "", input.feedback);
      }
      if (input.previousResult?.summary) {
        lines.push("", "## \u4E0A\u4E00\u8F6E\u53D8\u66F4\u6458\u8981", "", input.previousResult.summary);
      }
      if (this.mode === "test-fail") {
        lines.push("", `- \u6D4B\u8BD5\u6807\u8BB0\uFF1A${FAKE_TEST_FAIL_MARKER}`);
      }
      await fs4.mkdir(docsDir, { recursive: true });
      await fs4.writeFile(target, `${lines.join("\n")}
`, "utf8");
      if (this.mode === "test-fail") {
        await fs4.writeFile(path4.join(repoRoot, FAKE_TEST_FAIL_MARKER), "fail\n", "utf8");
      }
      const summary = `\u66F4\u65B0\u4E86 docs/agent-change.md\uFF08\u4EFB\u52A1\uFF1A${input.task.title}\uFF09`;
      changedRepos.push({ repoFullPath: repo.repoFullPath, summary });
      log(`FakeAgentRunner \u5DF2\u4FEE\u6539 ${repo.repoFullPath}/docs/agent-change.md`);
    }
    checkCanceled();
    return {
      changedRepos,
      summary: `\u5DF2\u5B8C\u6210\u4EFB\u52A1\u300C${input.task.title}\u300D\uFF1A${changedRepos.map((item) => item.summary).join("\uFF1B")}${input.feedback ? `\uFF08\u5DF2\u6309\u53CD\u9988\u8C03\u6574\uFF1A${input.feedback.slice(0, 120)}\uFF09` : ""}`
    };
  }
};
var DEFAULT_AGENT_WORKSPACE_ROOT = "D:\\flux-pm-data\\agent-workspaces";
var DEFAULT_AGENT_TIMEOUT_MS = 10 * 60 * 1e3;
var DEFAULT_AGENT_MAX_STEPS = 24;
var DEFAULT_AGENT_COMMAND_TIMEOUT_MS = 6e4;
var DEFAULT_DSH_PROFILE = "headless";
var DEFAULT_DSH_BIN_RELATIVE = path5.join(
  "tools",
  "agent-worker",
  "node_modules",
  "@deepseek-ai",
  "dsh",
  "lib",
  "bin.js"
);
function readInt(value, fallback, name, min, max) {
  if (value === void 0 || value.trim() === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`\u73AF\u5883\u53D8\u91CF ${name} \u9700\u8981\u662F ${min}\u2013${max} \u4E4B\u95F4\u7684\u6574\u6570\uFF0C\u5F53\u524D\u503C\u4E0D\u5408\u6CD5\u3002`);
  }
  return parsed;
}
function readBool2(value, fallback) {
  if (value === void 0 || value.trim() === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}
function resolveDefaultDshBin(startDir = process.cwd()) {
  let current = path5.resolve(startDir);
  for (let i = 0; i < 8; i += 1) {
    const candidate = path5.join(current, DEFAULT_DSH_BIN_RELATIVE);
    try {
      if (fs5.existsSync(candidate)) return candidate;
    } catch {
    }
    const parent = path5.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path5.resolve(startDir, DEFAULT_DSH_BIN_RELATIVE);
}
function loadAgentConfig(env = process.env) {
  const runnerRaw = env.AGENT_RUNNER?.trim().toLowerCase() || "fake";
  if (runnerRaw !== "fake" && runnerRaw !== "dsh" && runnerRaw !== "api") {
    throw new Error("\u73AF\u5883\u53D8\u91CF AGENT_RUNNER \u53EA\u80FD\u662F fake\u3001dsh \u6216 api\uFF0C\u5F53\u524D\u503C\u4E0D\u5408\u6CD5\u3002");
  }
  const fakeModeRaw = env.AGENT_FAKE_MODE?.trim().toLowerCase() || "success";
  const allowedFakeModes = ["success", "fail", "no-changes", "test-fail"];
  if (!allowedFakeModes.includes(fakeModeRaw)) {
    throw new Error("\u73AF\u5883\u53D8\u91CF AGENT_FAKE_MODE \u53EA\u80FD\u662F success\u3001fail\u3001no-changes \u6216 test-fail\u3002");
  }
  const timeoutMs = readInt(
    env.AGENT_TIMEOUT_MS,
    DEFAULT_AGENT_TIMEOUT_MS,
    "AGENT_TIMEOUT_MS",
    1e3,
    36e5
  );
  const maxSteps = readInt(env.AGENT_MAX_STEPS, DEFAULT_AGENT_MAX_STEPS, "AGENT_MAX_STEPS", 1, 100);
  const commandTimeoutMs = readInt(
    env.AGENT_COMMAND_TIMEOUT_MS,
    DEFAULT_AGENT_COMMAND_TIMEOUT_MS,
    "AGENT_COMMAND_TIMEOUT_MS",
    1e3,
    6e5
  );
  const workspaceRoot = env.AGENT_WORKSPACE_ROOT?.trim() || DEFAULT_AGENT_WORKSPACE_ROOT;
  const apiKey = env.DEEPSEEK_API_KEY?.trim() || env.DSH_API_KEY?.trim() || "";
  return {
    runner: runnerRaw,
    workspaceRoot,
    timeoutMs,
    maxSteps,
    commandTimeoutMs,
    ...env.AGENT_TEST_COMMAND?.trim() ? { testCommand: env.AGENT_TEST_COMMAND.trim() } : {},
    keepWorkspace: readBool2(env.AGENT_KEEP_WORKSPACE, false),
    fakeMode: fakeModeRaw,
    fakeTouchAll: readBool2(env.AGENT_FAKE_TOUCH_ALL, false),
    dsh: {
      bin: env.DSH_BIN?.trim() || resolveDefaultDshBin(),
      profile: env.DSH_PROFILE?.trim() || DEFAULT_DSH_PROFILE,
      ...env.DSH_MODEL?.trim() ? { model: env.DSH_MODEL.trim() } : {},
      apiKey,
      timeoutMs
    }
  };
}
function createAgentRunner(config) {
  if (config.runner === "fake") {
    return new FakeAgentRunner({
      mode: config.fakeMode,
      touchAll: config.fakeTouchAll
    });
  }
  if (config.runner === "api") {
    return {
      name: "api",
      async run() {
        throw new AgentConfigurationError(
          "\u5DF2\u8BBE\u7F6E\u4E3A\u4F7F\u7528\u6A21\u578B\u901A\u9053\u6267\u884C\uFF0C\u4F46\u8FD8\u6CA1\u6709\u914D\u7F6E\u7F16\u7801\u6A21\u578B\uFF0C\u8BF7\u5728\u540E\u53F0\u6A21\u578B\u8BBE\u7F6E\u91CC\u914D\u7F6E\u540E\u518D\u8BD5\u3002"
        );
      }
    };
  }
  return new DshHeadlessRunner(config.dsh);
}
function agentSecrets(config) {
  return [config.dsh.apiKey].filter((value) => value.length > 0);
}
function runProcess(command, args, options) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn2(command, args, {
        cwd: options.cwd,
        env: options.env ?? process.env,
        windowsHide: true,
        shell: options.shell ?? false,
        stdio: ["ignore", "pipe", "pipe"]
      });
    } catch (error) {
      resolve({
        code: -1,
        stdout: "",
        stderr: error instanceof Error ? error.message : String(error),
        timedOut: false,
        aborted: Boolean(options.signal?.aborted)
      });
      return;
    }
    let stdout = "";
    let stderr = "";
    let settled = false;
    let timedOut = false;
    let aborted = false;
    let timer = null;
    const cleanup = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      options.signal?.removeEventListener("abort", onAbort);
    };
    const finish = (code) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ code, stdout, stderr, timedOut, aborted });
    };
    const killChild = () => {
      try {
        child.kill();
      } catch {
      }
    };
    const onAbort = () => {
      aborted = true;
      killChild();
      finish(130);
    };
    if (options.signal?.aborted) {
      onAbort();
      return;
    }
    options.signal?.addEventListener("abort", onAbort, { once: true });
    if (options.timeoutMs && options.timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true;
        killChild();
        finish(124);
      }, options.timeoutMs);
    }
    child.stdout?.on("data", (chunk) => {
      stdout += String(chunk);
      if (stdout.length > 2e6) stdout = stdout.slice(-1e6);
    });
    child.stderr?.on("data", (chunk) => {
      stderr += String(chunk);
      if (stderr.length > 2e6) stderr = stderr.slice(-1e6);
    });
    child.on("error", (error) => {
      stderr += `
${error.message}`;
      finish(-1);
    });
    child.on("close", (code) => finish(code ?? -1));
  });
}
function safePathSegment(value, fallback = "item") {
  const cleaned = String(value ?? "").trim().replace(/[^A-Za-z0-9._-]+/g, "-").replace(/\.{2,}/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 80);
  return cleaned || fallback;
}
function resolveInside(root, ...segments) {
  const resolvedRoot = path6.resolve(root);
  const target = path6.resolve(resolvedRoot, ...segments);
  if (target !== resolvedRoot && !target.startsWith(resolvedRoot + path6.sep)) {
    throw new Error("\u5DE5\u4F5C\u533A\u8DEF\u5F84\u8D85\u51FA\u5141\u8BB8\u8303\u56F4\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE");
  }
  return target;
}
function buildTaskBranchName(taskId, title) {
  const shortId = String(taskId ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "task";
  const slug = String(title ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/g, "");
  return `agent/${shortId}-${slug || "task"}`;
}
async function createGitAskpass(baseDir, nodeBinary = process.execPath) {
  const dir = resolveInside(baseDir, ".git-askpass");
  await fs6.mkdir(dir, { recursive: true });
  const cjsPath = path6.join(dir, "askpass.cjs");
  const script = [
    "const prompt = process.argv[2] || '';",
    "if (/user|\u8D26\u53F7|\u7528\u6237/i.test(prompt)) {",
    "  process.stdout.write('oauth2');",
    "} else {",
    "  process.stdout.write(process.env.FLUX_GIT_TOKEN || '');",
    "}"
  ].join("\n");
  await fs6.writeFile(cjsPath, `${script}
`, "utf8");
  if (process.platform === "win32") {
    const cmdPath = path6.join(dir, "askpass.cmd");
    const cmd = `@echo off\r
"${nodeBinary}" "%~dp0askpass.cjs" %*\r
`;
    await fs6.writeFile(cmdPath, cmd, "utf8");
    return { dir, path: cmdPath };
  }
  const shPath = path6.join(dir, "askpass.sh");
  const sh = `#!/bin/sh
exec "${nodeBinary}" "$(dirname "$0")/askpass.cjs" "$@"
`;
  await fs6.writeFile(shPath, sh, "utf8");
  await fs6.chmod(shPath, 448).catch(() => {
  });
  return { dir, path: shPath };
}
function buildGitEnv(options = {}) {
  const env = {
    ...process.env,
    ...options.baseEnv ?? {},
    GIT_TERMINAL_PROMPT: "0"
  };
  if (options.askpassPath) env.GIT_ASKPASS = options.askpassPath;
  if (options.token) env.FLUX_GIT_TOKEN = options.token;
  return env;
}
async function runGit2(args, options) {
  const result = await runProcess(options.gitBinary ?? "git", args, {
    cwd: options.cwd,
    env: options.env,
    timeoutMs: options.timeoutMs ?? 12e4,
    signal: options.signal
  });
  const raw = result.stderr || result.stdout;
  const safeError = sanitizeSecretText(raw, options.secrets ?? []).trim().slice(0, 400);
  return { ...result, safeError };
}
async function cloneRepo(options) {
  const result = await runGit2(["clone", options.cloneUrl, options.targetDir], {
    ...options,
    cwd: options.cwd
  });
  if (result.code !== 0) {
    throw new Error(
      `\u62C9\u53D6\u4EE3\u7801\u4ED3\u5E93 ${options.label} \u5931\u8D25\uFF1A${result.safeError || `\u9000\u51FA\u7801 ${result.code}`}`
    );
  }
}
async function checkoutTaskBranch(options) {
  const cwd = options.repoDir;
  const baseResult = await runGit2(["rev-parse", "--abbrev-ref", "HEAD"], { ...options, cwd });
  if (baseResult.code !== 0) {
    throw new Error(`\u8BFB\u53D6\u4ED3\u5E93\u9ED8\u8BA4\u5206\u652F\u5931\u8D25\uFF1A${baseResult.safeError || "\u672A\u77E5\u9519\u8BEF"}`);
  }
  let baseBranch = baseResult.stdout.trim();
  if (!baseBranch || baseBranch === "HEAD") baseBranch = "master";
  await runGit2(["config", "user.email", "flux-ai@local"], { ...options, cwd });
  await runGit2(["config", "user.name", "flux-ai"], { ...options, cwd });
  const remoteCheck = await runGit2(
    ["ls-remote", "--heads", "origin", `refs/heads/${options.branchName}`],
    { ...options, cwd }
  );
  if (remoteCheck.code !== 0) {
    throw new Error(`\u68C0\u67E5\u8FDC\u7A0B\u5206\u652F\u5931\u8D25\uFF1A${remoteCheck.safeError || `\u9000\u51FA\u7801 ${remoteCheck.code}`}`);
  }
  const remoteExists = remoteCheck.stdout.trim().length > 0;
  if (remoteExists) {
    const fetched = await runGit2(["fetch", "origin", options.branchName], { ...options, cwd });
    if (fetched.code !== 0) {
      throw new Error(`\u62C9\u53D6\u5DF2\u6709\u4EFB\u52A1\u5206\u652F\u5931\u8D25\uFF1A${fetched.safeError || `\u9000\u51FA\u7801 ${fetched.code}`}`);
    }
    const checkout = await runGit2(
      ["checkout", "-B", options.branchName, `origin/${options.branchName}`],
      { ...options, cwd }
    );
    if (checkout.code !== 0) {
      throw new Error(`\u5207\u6362\u5230\u5DF2\u6709\u4EFB\u52A1\u5206\u652F\u5931\u8D25\uFF1A${checkout.safeError || `\u9000\u51FA\u7801 ${checkout.code}`}`);
    }
  } else {
    const checkout = await runGit2(["checkout", "-b", options.branchName], { ...options, cwd });
    if (checkout.code !== 0) {
      throw new Error(`\u521B\u5EFA\u4EFB\u52A1\u5206\u652F\u5931\u8D25\uFF1A${checkout.safeError || `\u9000\u51FA\u7801 ${checkout.code}`}`);
    }
  }
  const headResult = await runGit2(["rev-parse", "HEAD"], { ...options, cwd });
  if (headResult.code !== 0) {
    throw new Error(`\u8BFB\u53D6\u5206\u652F\u6700\u65B0\u63D0\u4EA4\u5931\u8D25\uFF1A${headResult.safeError || "\u672A\u77E5\u9519\u8BEF"}`);
  }
  return {
    baseBranch,
    branchName: options.branchName,
    startHead: headResult.stdout.trim(),
    reusedRemoteBranch: remoteExists
  };
}
async function detectRepoChanges(options) {
  const cwd = options.repoDir;
  const status = await runGit2(["status", "--porcelain"], { ...options, cwd });
  if (status.code !== 0) {
    throw new Error(`\u68C0\u67E5\u4ED3\u5E93\u6539\u52A8\u5931\u8D25\uFF1A${status.safeError || `\u9000\u51FA\u7801 ${status.code}`}`);
  }
  const head = await runGit2(["rev-parse", "HEAD"], { ...options, cwd });
  if (head.code !== 0) {
    throw new Error(`\u8BFB\u53D6\u4ED3\u5E93\u63D0\u4EA4\u5931\u8D25\uFF1A${head.safeError || `\u9000\u51FA\u7801 ${head.code}`}`);
  }
  const headSha = head.stdout.trim();
  const dirty = status.stdout.trim().length > 0;
  return { dirty, head: headSha, changed: dirty || headSha !== options.startHead };
}
async function commitAll(options) {
  const cwd = options.repoDir;
  const add = await runGit2(["add", "-A"], { ...options, cwd });
  if (add.code !== 0) {
    throw new Error(`\u6682\u5B58\u4EE3\u7801\u6539\u52A8\u5931\u8D25\uFF1A${add.safeError || `\u9000\u51FA\u7801 ${add.code}`}`);
  }
  const diff = await runGit2(["diff", "--cached", "--quiet"], { ...options, cwd });
  if (diff.code === 0) return false;
  const commit = await runGit2(["commit", "-m", options.message], { ...options, cwd });
  if (commit.code !== 0) {
    throw new Error(`\u63D0\u4EA4\u4EE3\u7801\u6539\u52A8\u5931\u8D25\uFF1A${commit.safeError || `\u9000\u51FA\u7801 ${commit.code}`}`);
  }
  return true;
}
async function pushBranch(options) {
  const result = await runGit2(["push", "-u", "origin", options.branchName], {
    ...options,
    cwd: options.repoDir
  });
  if (result.code !== 0) {
    throw new Error(`\u63A8\u9001\u5206\u652F ${options.branchName} \u5931\u8D25\uFF1A${result.safeError || `\u9000\u51FA\u7801 ${result.code}`}`);
  }
}
async function countCommitsAhead(options) {
  const result = await runGit2(["rev-list", "--count", `${options.baseBranch}..HEAD`], {
    ...options,
    cwd: options.repoDir
  });
  if (result.code !== 0) return 0;
  const count = Number.parseInt(result.stdout.trim(), 10);
  return Number.isFinite(count) && count > 0 ? count : 0;
}
var LIST_FILES_DEFAULT_MAX_DEPTH = 4;
var LIST_FILES_LIMIT = 200;
var READ_FILE_MAX_CHARS = 2e4;
var COMMAND_OUTPUT_MAX_CHARS = 12e3;
var DEFAULT_COMMAND_TIMEOUT_MS = 6e4;
var IGNORED_DIRECTORIES = /* @__PURE__ */ new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".next",
  ".nuxt",
  ".turbo",
  ".cache",
  ".idea",
  ".vscode"
]);
var API_AGENT_TOOLS = [
  {
    type: "function",
    function: {
      name: "list_files",
      description: "\u5217\u51FA\u5DE5\u4F5C\u533A\u5185\u7684\u6587\u4EF6\uFF08\u5FFD\u7565 .git\u3001node_modules\u3001dist \u7B49\u76EE\u5F55\uFF0C\u6700\u591A\u8FD4\u56DE 200 \u9879\uFF09\uFF0C\u7528\u4E8E\u4E86\u89E3\u9879\u76EE\u7ED3\u6784\u3002",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "\u76F8\u5BF9\u5DE5\u4F5C\u533A\u7684\u76EE\u5F55\u6216\u6587\u4EF6\u8DEF\u5F84\uFF0C\u53EF\u9009\uFF0C\u9ED8\u8BA4\u5DE5\u4F5C\u533A\u6839\u76EE\u5F55" },
          max_depth: { type: "integer", description: "\u6700\u591A\u5411\u4E0B\u904D\u5386\u51E0\u5C42\u76EE\u5F55\uFF0C\u9ED8\u8BA4 4\uFF0C\u8303\u56F4 1\u201312" }
        },
        additionalProperties: false
      }
    }
  },
  {
    type: "function",
    function: {
      name: "read_file",
      description: "\u8BFB\u53D6\u5DE5\u4F5C\u533A\u5185\u67D0\u4E2A\u6587\u672C\u6587\u4EF6\u7684\u5185\u5BB9\uFF0C\u53EF\u6307\u5B9A\u8D77\u6B62\u884C\u53F7\uFF1B\u5355\u6B21\u6700\u591A\u8FD4\u56DE\u7EA6 20000 \u4E2A\u5B57\u7B26\u3002",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "\u76F8\u5BF9\u5DE5\u4F5C\u533A\u7684\u6587\u4EF6\u8DEF\u5F84" },
          start_line: { type: "integer", description: "\u8D77\u59CB\u884C\u53F7\uFF08\u4ECE 1 \u5F00\u59CB\uFF09\uFF0C\u53EF\u9009" },
          end_line: { type: "integer", description: "\u7ED3\u675F\u884C\u53F7\uFF08\u5305\u542B\uFF09\uFF0C\u53EF\u9009" }
        },
        required: ["path"],
        additionalProperties: false
      }
    }
  },
  {
    type: "function",
    function: {
      name: "write_file",
      description: "\u5728\u5DE5\u4F5C\u533A\u5185\u521B\u5EFA\u6216\u8986\u76D6\u5199\u5165\u4E00\u4E2A\u6587\u4EF6\uFF08\u81EA\u52A8\u521B\u5EFA\u7236\u76EE\u5F55\uFF09\uFF1B\u4E0D\u80FD\u5199\u5165 .git \u76EE\u5F55\u6216\u5DE5\u4F5C\u533A\u5916\u8DEF\u5F84\u3002",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "\u76F8\u5BF9\u5DE5\u4F5C\u533A\u7684\u6587\u4EF6\u8DEF\u5F84" },
          content: { type: "string", description: "\u5B8C\u6574\u7684\u6587\u4EF6\u5185\u5BB9\uFF08UTF-8 \u6587\u672C\uFF09" }
        },
        required: ["path", "content"],
        additionalProperties: false
      }
    }
  },
  {
    type: "function",
    function: {
      name: "run_command",
      description: "\u5728\u5DE5\u4F5C\u533A\u5185\u8FD0\u884C\u4E00\u6761\u547D\u4EE4\uFF08\u9ED8\u8BA4\u8D85\u65F6 60 \u79D2\uFF0C\u8F93\u51FA\u6700\u591A\u8FD4\u56DE\u7EA6 12000 \u4E2A\u5B57\u7B26\uFF09\uFF0C\u7528\u4E8E\u8FD0\u884C\u6D4B\u8BD5\u3001\u6784\u5EFA\u6216\u67E5\u770B\u6587\u4EF6\uFF1B\u4F1A\u5254\u9664\u654F\u611F\u73AF\u5883\u53D8\u91CF\u3002",
      parameters: {
        type: "object",
        properties: {
          command: { type: "string", description: "\u8981\u8FD0\u884C\u7684\u547D\u4EE4" },
          cwd: { type: "string", description: "\u76F8\u5BF9\u5DE5\u4F5C\u533A\u7684\u5DE5\u4F5C\u76EE\u5F55\uFF0C\u53EF\u9009\uFF0C\u9ED8\u8BA4\u5DE5\u4F5C\u533A\u6839\u76EE\u5F55" }
        },
        required: ["command"],
        additionalProperties: false
      }
    }
  }
];
var SENSITIVE_ENV_NAME_PATTERN = /(?:^|_)(?:API_KEY|KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIALS?)(?:$|_)/i;
var SENSITIVE_ENV_EXACT = /* @__PURE__ */ new Set([
  "DATABASE_URL",
  "TEST_DATABASE_URL",
  "GIT_ASKPASS",
  "FLUX_GIT_TOKEN",
  "GITEE_TOKEN",
  "DEEPSEEK_API_KEY",
  "DSH_API_KEY",
  "MODEL_KEY_SECRET",
  "SESSION_SECRET",
  "PGPASSWORD"
]);
function sanitizeCommandEnv(env = process.env) {
  const out = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === void 0) continue;
    if (SENSITIVE_ENV_EXACT.has(key.toUpperCase())) continue;
    if (SENSITIVE_ENV_NAME_PATTERN.test(key)) continue;
    out[key] = value;
  }
  return out;
}
function clip2(text2, max) {
  const value = String(text2 ?? "");
  if (value.length <= max) return value;
  return `${value.slice(0, max)}
\u2026\uFF08\u5185\u5BB9\u5DF2\u622A\u65AD\uFF0C\u4EC5\u663E\u793A\u524D ${max} \u4E2A\u5B57\u7B26\uFF09`;
}
function toRelativePosix(root, target) {
  const rel = path7.relative(root, target);
  if (!rel) return ".";
  return rel.split(path7.sep).join("/");
}
var AgentToolExecutor = class {
  workspaceDir;
  secrets;
  env;
  commandTimeoutMs;
  signal;
  runProcessImpl;
  maxListFiles;
  maxReadChars;
  maxCommandOutputChars;
  constructor(options) {
    this.workspaceDir = path7.resolve(options.workspaceDir);
    this.secrets = (options.secrets ?? []).filter((value) => typeof value === "string" && value.length > 0);
    this.env = options.env ?? process.env;
    this.commandTimeoutMs = Math.max(1, options.commandTimeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS);
    this.signal = options.signal;
    this.runProcessImpl = options.runProcessImpl ?? runProcess;
    this.maxListFiles = options.maxListFiles ?? LIST_FILES_LIMIT;
    this.maxReadChars = options.maxReadChars ?? READ_FILE_MAX_CHARS;
    this.maxCommandOutputChars = options.maxCommandOutputChars ?? COMMAND_OUTPUT_MAX_CHARS;
  }
  assertNotCanceled() {
    if (this.signal?.aborted) throw new AgentCanceledError();
  }
  sanitize(text2) {
    return sanitizeSecretText(text2, this.secrets);
  }
  resolvePath(input) {
    if (typeof input !== "string") {
      throw new Error("\u53C2\u6570 path \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
    }
    const raw = input.trim();
    if (!raw) throw new Error("\u53C2\u6570 path \u4E0D\u80FD\u4E3A\u7A7A");
    const target = resolveInside(this.workspaceDir, raw);
    const relative = toRelativePosix(this.workspaceDir, target);
    return { target, relative };
  }
  async execute(name, args) {
    this.assertNotCanceled();
    switch (name) {
      case "list_files":
        return this.listFiles(args);
      case "read_file":
        return this.readFile(args);
      case "write_file":
        return this.writeFile(args);
      case "run_command":
        return this.runCommand(args);
      default:
        throw new Error(`\u4E0D\u8BA4\u8BC6\u8FD9\u4E2A\u5DE5\u5177\uFF1A${name}`);
    }
  }
  async listFiles(args) {
    const target = args.path === void 0 ? this.workspaceDir : this.resolvePath(args.path).target;
    let stat;
    try {
      stat = await fs7.stat(target);
    } catch {
      throw new Error(`\u8DEF\u5F84\u4E0D\u5B58\u5728\uFF1A${toRelativePosix(this.workspaceDir, target)}`);
    }
    if (!stat.isDirectory()) {
      throw new Error(`list_files \u53EA\u652F\u6301\u76EE\u5F55\uFF1A${toRelativePosix(this.workspaceDir, target)}`);
    }
    const depthRaw = typeof args.max_depth === "number" && Number.isFinite(args.max_depth) ? Math.trunc(args.max_depth) : LIST_FILES_DEFAULT_MAX_DEPTH;
    const maxDepth = Math.min(12, Math.max(1, depthRaw));
    const results = [];
    let truncated = false;
    const walk = async (dir, depth) => {
      this.assertNotCanceled();
      let entries;
      try {
        entries = await fs7.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        this.assertNotCanceled();
        if (entry.isDirectory()) {
          if (IGNORED_DIRECTORIES.has(entry.name)) continue;
          if (depth < maxDepth) await walk(path7.join(dir, entry.name), depth + 1);
          continue;
        }
        if (!entry.isFile()) continue;
        if (results.length >= this.maxListFiles) {
          truncated = true;
          return;
        }
        results.push(toRelativePosix(this.workspaceDir, path7.join(dir, entry.name)));
      }
    };
    await walk(target, 0);
    if (results.length === 0) return "\uFF08\u6CA1\u6709\u627E\u5230\u6587\u4EF6\uFF09";
    return results.join("\n") + (truncated ? `
\u2026\uFF08\u6700\u591A\u663E\u793A ${this.maxListFiles} \u9879\uFF0C\u8BF7\u7F29\u5C0F\u76EE\u5F55\u8303\u56F4\uFF09` : "");
  }
  async readFile(args) {
    const { target, relative } = this.resolvePath(args.path);
    let stat;
    try {
      stat = await fs7.stat(target);
    } catch {
      throw new Error(`\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${relative}`);
    }
    if (stat.isDirectory()) throw new Error(`\u8FD9\u662F\u4E00\u4E2A\u76EE\u5F55\uFF0C\u4E0D\u80FD\u8BFB\u53D6\uFF1A${relative}`);
    const content = await fs7.readFile(target, "utf8");
    const lines = content.split(/\r?\n/);
    const parseLine = (value, fallback) => {
      if (value === void 0 || value === null) return fallback;
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new Error("\u884C\u53F7\u5FC5\u987B\u662F\u6574\u6570");
      }
      return Math.trunc(value);
    };
    const startRaw = parseLine(args.start_line, 1);
    const endRaw = parseLine(args.end_line, lines.length);
    if (startRaw < 1) throw new Error("start_line \u5FC5\u987B\u4ECE 1 \u5F00\u59CB");
    if (endRaw < 1) throw new Error("end_line \u5FC5\u987B\u4ECE 1 \u5F00\u59CB");
    const start = Math.min(startRaw, lines.length);
    const end = Math.max(start, Math.min(endRaw, lines.length));
    const selected = lines.slice(start - 1, end).join("\n");
    const clipped = clip2(selected, this.maxReadChars);
    return `\u6587\u4EF6\uFF1A${relative}\uFF08\u7B2C ${start}\u2013${end} \u884C\uFF0C\u5171 ${lines.length} \u884C\uFF09
${clipped}`;
  }
  async writeFile(args) {
    if (typeof args.path !== "string" || !args.path.trim()) {
      throw new Error("\u53C2\u6570 path \u4E0D\u80FD\u4E3A\u7A7A");
    }
    if (typeof args.content !== "string") {
      throw new Error("\u53C2\u6570 content \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
    }
    const { target, relative } = this.resolvePath(args.path);
    const segments = relative.split("/");
    if (segments.some((segment) => segment.toLowerCase() === ".git")) {
      throw new Error("\u4E0D\u5141\u8BB8\u5199\u5165 .git \u76EE\u5F55");
    }
    if (relative === ".") throw new Error("\u5199\u5165\u8DEF\u5F84\u4E0D\u80FD\u662F\u5DE5\u4F5C\u533A\u6839\u76EE\u5F55");
    await fs7.mkdir(path7.dirname(target), { recursive: true });
    await fs7.writeFile(target, args.content, "utf8");
    const bytes = Buffer.byteLength(args.content, "utf8");
    return `\u5DF2\u5199\u5165 ${relative}\uFF08${bytes} \u5B57\u8282\uFF09`;
  }
  async runCommand(args) {
    if (typeof args.command !== "string" || !args.command.trim()) {
      throw new Error("\u53C2\u6570 command \u4E0D\u80FD\u4E3A\u7A7A");
    }
    const cwd = args.cwd === void 0 ? this.workspaceDir : this.resolvePath(args.cwd).target;
    try {
      const stat = await fs7.stat(cwd);
      if (!stat.isDirectory()) throw new Error("not directory");
    } catch {
      throw new Error(`\u5DE5\u4F5C\u76EE\u5F55\u4E0D\u5B58\u5728\uFF1A${toRelativePosix(this.workspaceDir, cwd)}`);
    }
    this.assertNotCanceled();
    const env = sanitizeCommandEnv({ ...process.env, ...this.env });
    const secretValues = new Set(this.secrets.filter((value) => value.length >= 4));
    for (const [key, value] of Object.entries(env)) {
      if (value && [...secretValues].some((secret) => value.includes(secret))) {
        delete env[key];
      }
    }
    const result = await this.runProcessImpl(args.command, [], {
      cwd,
      env,
      timeoutMs: this.commandTimeoutMs,
      signal: this.signal,
      shell: true
    });
    if (result.aborted) throw new AgentCanceledError();
    const combined = this.sanitize(
      [result.stdout, result.stderr ? `[stderr]
${result.stderr}` : ""].filter((part) => part && part.trim().length > 0).join("\n")
    ).trim();
    const clipped = clip2(combined || "\uFF08\u65E0\u8F93\u51FA\uFF09", this.maxCommandOutputChars);
    if (result.timedOut) {
      const seconds = Math.max(1, Math.round(this.commandTimeoutMs / 1e3));
      return `\u547D\u4EE4\u6267\u884C\u8D85\u65F6\uFF08\u8D85\u8FC7 ${seconds} \u79D2\uFF09\u5E76\u5DF2\u7EC8\u6B62\uFF0C\u9000\u51FA\u7801\uFF1A${result.code}
${clipped}`;
    }
    return `\u9000\u51FA\u7801\uFF1A${result.code}
${clipped}`;
  }
};
var ENCRYPTED_SECRET_PREFIX = "enc:v1:";
var KEY_BYTES = 32;
var IV_BYTES = 12;
var TAG_BYTES = 16;
var SCRYPT_SALT = "flux-pm:model-key:v1";
function deriveModelKey(secret) {
  const trimmed = String(secret ?? "").trim();
  if (!trimmed) {
    throw new Error("\u6A21\u578B\u5BC6\u94A5\u53E3\u4EE4\u4E0D\u80FD\u4E3A\u7A7A");
  }
  const normalized = trimmed.replace(/-/g, "+").replace(/_/g, "/");
  if (/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    const decoded = Buffer.from(normalized, "base64");
    if (decoded.length === KEY_BYTES) {
      return decoded;
    }
  }
  return scryptSync(trimmed, SCRYPT_SALT, KEY_BYTES);
}
function decryptSecret(payload, secret) {
  if (typeof payload !== "string" || !payload.startsWith(ENCRYPTED_SECRET_PREFIX)) {
    throw new Error("\u5BC6\u6587\u683C\u5F0F\u4E0D\u6B63\u786E");
  }
  const parts = payload.slice(ENCRYPTED_SECRET_PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("\u5BC6\u6587\u683C\u5F0F\u4E0D\u6B63\u786E");
  }
  const [ivRaw, tagRaw, cipherRaw] = parts;
  if (!ivRaw || !tagRaw || !cipherRaw) {
    throw new Error("\u5BC6\u6587\u683C\u5F0F\u4E0D\u6B63\u786E");
  }
  let iv;
  let tag;
  let data;
  try {
    iv = Buffer.from(ivRaw, "base64");
    tag = Buffer.from(tagRaw, "base64");
    data = Buffer.from(cipherRaw, "base64");
  } catch {
    throw new Error("\u5BC6\u6587\u683C\u5F0F\u4E0D\u6B63\u786E");
  }
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error("\u5BC6\u6587\u683C\u5F0F\u4E0D\u6B63\u786E");
  }
  try {
    const key = deriveModelKey(secret);
    const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("\u5BC6\u94A5\u65E0\u6CD5\u89E3\u5BC6\uFF08\u53E3\u4EE4\u4E0D\u5339\u914D\u6216\u5BC6\u6587\u88AB\u7BE1\u6539\uFF09");
  }
}
var fallbackWarned = false;
function resolveModelKeySecret(env = process.env, options = {}) {
  const primary = env.MODEL_KEY_SECRET?.trim();
  if (primary) {
    return { secret: primary, source: "MODEL_KEY_SECRET" };
  }
  const fallback = env.SESSION_SECRET?.trim();
  if (fallback) {
    if (!fallbackWarned) {
      fallbackWarned = true;
      const warn = options.warn ?? ((message) => console.warn(message));
      warn("\u672A\u914D\u7F6E MODEL_KEY_SECRET\uFF0C\u6682\u7528 SESSION_SECRET \u6D3E\u751F\u6A21\u578B\u5BC6\u94A5\u52A0\u5BC6\u53E3\u4EE4\uFF1B\u751F\u4EA7\u73AF\u5883\u8BF7\u5355\u72EC\u914D\u7F6E MODEL_KEY_SECRET\u3002");
    }
    return { secret: fallback, source: "SESSION_SECRET" };
  }
  throw new Error(
    "\u7F3A\u5C11 MODEL_KEY_SECRET\uFF0832 \u5B57\u8282 base64 \u6216\u4EFB\u610F\u53E3\u4EE4\uFF09\uFF0C\u8BF7\u5728 .env \u4E2D\u914D\u7F6E\uFF08\u53C2\u8003 .env.example\uFF09\uFF1B\u5F00\u53D1/\u6D4B\u8BD5\u4E5F\u53EF\u8BBE\u7F6E SESSION_SECRET \u515C\u5E95\u3002"
  );
}
var ModelClientError = class extends Error {
  code;
  status;
  constructor(code, message, status) {
    super(message);
    this.name = "ModelClientError";
    this.code = code;
    if (status !== void 0) this.status = status;
  }
};
function sanitizeModelErrorText(text2, secrets = []) {
  let result = String(text2 ?? "");
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      result = result.split(secret).join("***");
    }
  }
  result = result.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer ***");
  result = result.replace(/(\bhttps?:\/\/)[^/\s@]+@/gi, "$1***@");
  return result.replace(/\s+/g, " ").trim();
}
function normalizeChatCompletionsUrl(baseUrl) {
  const raw = String(baseUrl ?? "").trim();
  if (!raw) {
    throw new ModelClientError("config", "\u6A21\u578B\u901A\u9053\u7684\u63A5\u53E3\u5730\u5740\u4E0D\u80FD\u4E3A\u7A7A");
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ModelClientError("config", "\u6A21\u578B\u901A\u9053\u7684\u63A5\u53E3\u5730\u5740\u683C\u5F0F\u4E0D\u5BF9\uFF0C\u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ModelClientError("config", "\u6A21\u578B\u901A\u9053\u7684\u63A5\u53E3\u5730\u5740\u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934");
  }
  const trimmed = raw.replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}
function normalizeContent(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    const parts = [];
    for (const item of value) {
      if (typeof item === "string") {
        parts.push(item);
      } else if (item && typeof item === "object") {
        const text2 = item.text;
        if (typeof text2 === "string") parts.push(text2);
      }
    }
    return parts.join("");
  }
  return null;
}
function normalizeToolCalls(value) {
  if (!Array.isArray(value)) return [];
  const calls = [];
  value.forEach((item, index2) => {
    if (!item || typeof item !== "object") return;
    const record = item;
    const fn = record.function;
    if (!fn || typeof fn !== "object") return;
    const fnRecord = fn;
    const name = typeof fnRecord.name === "string" ? fnRecord.name.trim() : "";
    if (!name) return;
    let args = "";
    if (typeof fnRecord.arguments === "string") {
      args = fnRecord.arguments;
    } else if (fnRecord.arguments !== void 0 && fnRecord.arguments !== null) {
      try {
        args = JSON.stringify(fnRecord.arguments);
      } catch {
        args = "";
      }
    }
    const id = typeof record.id === "string" && record.id.trim() ? record.id.trim() : `call_${index2 + 1}`;
    calls.push({ id, name, arguments: args });
  });
  return calls;
}
function toFiniteNumber(value) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}
function normalizeUsage(value) {
  if (!value || typeof value !== "object") return void 0;
  const record = value;
  const input = toFiniteNumber(record.prompt_tokens ?? record.input_tokens ?? record.inputTokens);
  const output = toFiniteNumber(record.completion_tokens ?? record.output_tokens ?? record.outputTokens);
  const total = toFiniteNumber(record.total_tokens ?? record.totalTokens);
  if (input === null && output === null && total === null) return void 0;
  const inputTokens = input ?? 0;
  const outputTokens = output ?? 0;
  return {
    inputTokens,
    outputTokens,
    totalTokens: total ?? inputTokens + outputTokens
  };
}
function extractErrorDetail(text2, secrets) {
  const raw = String(text2 ?? "").trim();
  if (!raw) return "";
  let detail = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      const record = parsed;
      const errorField = record.error;
      if (errorField && typeof errorField === "object") {
        const message = errorField.message;
        if (typeof message === "string" && message.trim()) detail = message;
        else if (typeof errorField === "string") detail = errorField;
      } else if (typeof errorField === "string") {
        detail = errorField;
      } else if (typeof record.message === "string") {
        detail = record.message;
      }
    }
  } catch {
  }
  const safe = sanitizeModelErrorText(detail, secrets).slice(0, 180);
  return safe;
}
function mapHttpError(status, detail, secrets) {
  const suffix = detail ? `\uFF1A${sanitizeModelErrorText(detail, secrets)}` : "";
  if (status === 401) {
    return new ModelClientError(
      "http",
      `\u6A21\u578B\u670D\u52A1\u8BA4\u8BC1\u5931\u8D25\uFF08HTTP 401\uFF09\uFF0C\u8BF7\u68C0\u67E5\u5BC6\u94A5\u662F\u5426\u6B63\u786E\u6216\u5DF2\u8FC7\u671F${suffix}`,
      status
    );
  }
  if (status === 403) {
    return new ModelClientError(
      "http",
      `\u6CA1\u6709\u6743\u9650\u4F7F\u7528\u8FD9\u4E2A\u6A21\u578B\u901A\u9053\uFF08HTTP 403\uFF09\uFF0C\u8BF7\u68C0\u67E5\u5BC6\u94A5\u6743\u9650\u6216\u6A21\u578B\u662F\u5426\u5DF2\u5F00\u901A${suffix}`,
      status
    );
  }
  if (status === 404) {
    return new ModelClientError(
      "http",
      `\u6A21\u578B\u901A\u9053\u5730\u5740\u6216\u6A21\u578B\u4E0D\u5B58\u5728\uFF08HTTP 404\uFF09\uFF0C\u8BF7\u68C0\u67E5\u63A5\u53E3\u5730\u5740\u548C\u6A21\u578B\u540D\u79F0${suffix}`,
      status
    );
  }
  if (status === 429) {
    return new ModelClientError(
      "http",
      `\u6A21\u578B\u670D\u52A1\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\u6216\u989D\u5EA6\u4E0D\u8DB3\uFF08HTTP 429\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5${suffix}`,
      status
    );
  }
  if (status >= 500) {
    return new ModelClientError(
      "http",
      `\u6A21\u578B\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF08HTTP ${status}\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5${suffix}`,
      status
    );
  }
  return new ModelClientError("http", `\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u9519\u8BEF\uFF08HTTP ${status}\uFF09${suffix}`, status);
}
var DEFAULT_TIMEOUT_MS = 3e4;
async function chatCompletion(input) {
  const endpoint = normalizeChatCompletionsUrl(input.baseUrl);
  const apiKey = input.apiKey?.trim() ?? "";
  const model = String(input.model ?? "").trim();
  if (!model) {
    throw new ModelClientError("config", "\u6CA1\u6709\u6307\u5B9A\u8981\u8C03\u7528\u7684\u6A21\u578B\u540D\u79F0");
  }
  const timeoutMs = typeof input.timeoutMs === "number" && Number.isFinite(input.timeoutMs) && input.timeoutMs > 0 ? input.timeoutMs : DEFAULT_TIMEOUT_MS;
  const body = {
    model,
    messages: toOpenAiMessages(input.messages)
  };
  if (input.tools && input.tools.length > 0) body.tools = input.tools;
  if (input.toolChoice !== void 0) body.tool_choice = input.toolChoice;
  if (typeof input.temperature === "number" && Number.isFinite(input.temperature)) {
    body.temperature = input.temperature;
  }
  if (typeof input.maxTokens === "number" && Number.isFinite(input.maxTokens)) {
    body.max_tokens = Math.max(1, Math.trunc(input.maxTokens));
  }
  if (input.responseFormat) body.response_format = input.responseFormat;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json"
  };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const secrets = apiKey ? [apiKey] : [];
  const controller = new AbortController();
  let timedOut = false;
  let externallyAborted = false;
  const onExternalAbort = () => {
    externallyAborted = true;
    controller.abort();
  };
  if (input.signal?.aborted) {
    throw new ModelClientError("aborted", "\u6A21\u578B\u8C03\u7528\u5DF2\u53D6\u6D88");
  }
  input.signal?.addEventListener("abort", onExternalAbort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  timer.unref?.();
  let response;
  try {
    const fetchFn = input.fetchImpl ?? globalThis.fetch;
    response = await fetchFn(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });
  } catch (error) {
    if (timedOut) {
      throw new ModelClientError(
        "timeout",
        `\u6A21\u578B\u670D\u52A1\u54CD\u5E94\u8D85\u65F6\uFF08\u8D85\u8FC7 ${Math.max(1, Math.round(timeoutMs / 1e3))} \u79D2\uFF09\uFF0C\u8BF7\u68C0\u67E5\u901A\u9053\u5730\u5740\u6216\u7A0D\u540E\u91CD\u8BD5`
      );
    }
    if (externallyAborted || input.signal?.aborted) {
      throw new ModelClientError("aborted", "\u6A21\u578B\u8C03\u7528\u5DF2\u53D6\u6D88");
    }
    const reason = error instanceof Error ? sanitizeModelErrorText(error.message, secrets).slice(0, 180) : "";
    throw new ModelClientError(
      "network",
      `\u8FDE\u63A5\u6A21\u578B\u670D\u52A1\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u6216\u63A5\u53E3\u5730\u5740\u662F\u5426\u6B63\u786E${reason ? `\uFF08${reason}\uFF09` : ""}`
    );
  } finally {
    clearTimeout(timer);
    input.signal?.removeEventListener("abort", onExternalAbort);
  }
  const text2 = await response.text().catch(() => "");
  if (!response.ok) {
    throw mapHttpError(response.status, extractErrorDetail(text2, secrets), secrets);
  }
  let payload;
  try {
    payload = JSON.parse(text2);
  } catch {
    throw new ModelClientError(
      "invalid_response",
      "\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u7684\u5185\u5BB9\u4E0D\u662F\u5408\u6CD5 JSON\uFF0C\u8BF7\u68C0\u67E5\u901A\u9053\u662F\u5426\u517C\u5BB9 OpenAI \u63A5\u53E3"
    );
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ModelClientError("invalid_response", "\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u7684\u5185\u5BB9\u683C\u5F0F\u4E0D\u5BF9");
  }
  const record = payload;
  const choices = record.choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    const detail = extractErrorDetail(text2, secrets);
    throw new ModelClientError(
      "invalid_response",
      detail ? `\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u9519\u8BEF\uFF1A${detail}` : "\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u7684\u5185\u5BB9\u4E0D\u7B26\u5408 OpenAI \u517C\u5BB9\u683C\u5F0F\uFF08\u7F3A\u5C11 choices\uFF09"
    );
  }
  const first = choices[0];
  const message = first.message && typeof first.message === "object" ? first.message : {};
  const content = normalizeContent(message.content);
  const toolCalls = normalizeToolCalls(message.tool_calls);
  const finishReason = typeof first.finish_reason === "string" && first.finish_reason ? first.finish_reason : toolCalls.length > 0 ? "tool_calls" : "stop";
  const usage = normalizeUsage(record.usage);
  return {
    content,
    toolCalls,
    finishReason,
    ...usage ? { usage } : {},
    raw: payload
  };
}
function parseToolCallArguments(raw) {
  if (raw === null || raw === void 0) return { ok: true, value: {} };
  if (typeof raw === "object" && !Array.isArray(raw)) {
    return { ok: true, value: raw };
  }
  const text2 = String(raw).trim();
  if (!text2) return { ok: true, value: {} };
  let parsed;
  try {
    parsed = JSON.parse(text2);
  } catch {
    return { ok: false, error: "\u5DE5\u5177\u53C2\u6570\u4E0D\u662F\u5408\u6CD5\u7684 JSON" };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "\u5DE5\u5177\u53C2\u6570\u9700\u8981\u662F JSON \u5BF9\u8C61" };
  }
  return { ok: true, value: parsed };
}
function toOpenAiMessages(messages) {
  return messages.map((message) => {
    const out = { role: message.role, content: message.content };
    if (message.name) out.name = message.name;
    if (message.tool_call_id) out.tool_call_id = message.tool_call_id;
    if (message.tool_calls && message.tool_calls.length > 0) {
      out.tool_calls = message.tool_calls.map((call) => ({
        id: call.id,
        type: call.type ?? "function",
        function: { name: call.function.name, arguments: call.function.arguments }
      }));
    }
    return out;
  });
}
var DEFAULT_API_MAX_STEPS = 24;
var DEFAULT_API_TOTAL_TIMEOUT_MS = 10 * 60 * 1e3;
var DEFAULT_API_REQUEST_TIMEOUT_MS = 3e4;
var API_AGENT_SYSTEM_PROMPT = "\u4F60\u662F\u4E00\u4E2A\u5728\u72EC\u7ACB\u5DE5\u4F5C\u533A\u4E2D\u5DE5\u4F5C\u7684\u81EA\u52A8\u5F00\u53D1\u5DE5\u7A0B\u5E08\u3002\u4F60\u53EF\u4EE5\u901A\u8FC7\u5DE5\u5177\u67E5\u770B\u6587\u4EF6\u3001\u4FEE\u6539\u6587\u4EF6\u3001\u8FD0\u884C\u547D\u4EE4\u3002\u53EA\u5728\u5DE5\u4F5C\u533A\u5185\u4FEE\u6539\u4EE3\u7801\uFF0C\u4E0D\u8981\u8BBF\u95EE\u5DE5\u4F5C\u533A\u5916\u7684\u8DEF\u5F84\uFF1B\u5B8C\u6210\u540E\u7528\u7B80\u77ED\u4E2D\u6587\u603B\u7ED3\u6539\u4E86\u4EC0\u4E48\u3002";
function errorMessageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
function clip3(text2, max) {
  const value = String(text2 ?? "");
  if (value.length <= max) return value;
  return `${value.slice(0, max)}\u2026`;
}
function buildApiAgentPrompt(input) {
  const techPlan = input.project.techPlan ? clip3(JSON.stringify(input.project.techPlan), 2e3) : "\u672A\u63D0\u4F9B";
  const repoLines = input.repos.map((repo) => {
    const rel = repo.path || repo.repoFullPath.split("/").pop() || "repo";
    const relFromWorkspace = path8.relative(input.workspaceDir, repo.workspaceDir).split(path8.sep).join("/") || rel;
    return `- \u4ED3\u5E93 ${repo.repoFullPath}\uFF08\u89D2\u8272\uFF1A${repo.role || "\u672A\u6807\u6CE8"}\uFF09\uFF1A\u76EE\u5F55 \`${rel}\`\uFF08\u5DE5\u4F5C\u533A\u76F8\u5BF9\u8DEF\u5F84 \`${relFromWorkspace}\`\uFF09\uFF0C\u9ED8\u8BA4\u5206\u652F \`${repo.baseBranch}\`\uFF0C\u672C\u6B21\u5DE5\u4F5C\u5206\u652F \`${input.branchName}\``;
  });
  const lines = [
    "\u8BF7\u5728\u8FD9\u4E2A\u72EC\u7ACB\u5DE5\u4F5C\u533A\u91CC\u5B8C\u6210\u4E0B\u9762\u7684\u5F00\u53D1\u4EFB\u52A1\uFF0C\u76F4\u63A5\u4F7F\u7528\u5DE5\u5177\u8BFB\u53D6/\u4FEE\u6539\u6587\u4EF6\u5E76\u8FD0\u884C\u547D\u4EE4\u3002",
    "",
    "## \u4EFB\u52A1",
    `\u6807\u9898\uFF1A${input.task.title}`,
    "\u9A8C\u6536\u6807\u51C6\uFF1A",
    input.task.acceptance || "\u6309\u4EFB\u52A1\u6807\u9898\u5B8C\u6210\u6700\u5C0F\u53EF\u7528\u6539\u52A8\uFF0C\u5E76\u4FDD\u8BC1\u73B0\u6709\u529F\u80FD\u4E0D\u88AB\u7834\u574F\u3002",
    "",
    "## \u6240\u5C5E\u9700\u6C42",
    `\u6807\u9898\uFF1A${input.requirement.title}`,
    clip3(input.requirement.body, 8e3) || "\uFF08\u65E0\u6B63\u6587\uFF09"
  ];
  if (input.module) {
    lines.push(
      "",
      "## \u6240\u5C5E\u9636\u6BB5",
      `\u9636\u6BB5\uFF1A${input.module.title}`,
      `\u76EE\u6807\uFF1A${input.module.goal || "\uFF08\u672A\u586B\u5199\uFF09"}`,
      `\u8303\u56F4\uFF1A${input.module.scope || "\uFF08\u672A\u586B\u5199\uFF09"}`
    );
  }
  lines.push(
    "",
    "## \u9879\u76EE\u4FE1\u606F",
    `\u9879\u76EE\uFF1A${input.project.name}`,
    `\u6280\u672F\u65B9\u6848\uFF1A${techPlan}`,
    "",
    "## \u76EE\u6807\u4ED3\u5E93\u4E0E\u5206\u652F",
    ...repoLines.length > 0 ? repoLines : ["- \u6CA1\u6709\u53EF\u7528\u7684\u4ED3\u5E93\u76EE\u5F55"],
    `\u5DE5\u4F5C\u533A\u6839\u76EE\u5F55\uFF1A${input.workspaceDir}`,
    "",
    "## \u53EF\u7528\u5DE5\u5177\uFF08\u8DEF\u5F84\u90FD\u76F8\u5BF9\u5DE5\u4F5C\u533A\u6839\u76EE\u5F55\uFF09",
    "- list_files\uFF1A\u67E5\u770B\u5DE5\u4F5C\u533A\u6587\u4EF6\u7ED3\u6784\uFF1B",
    "- read_file\uFF1A\u8BFB\u53D6\u6587\u4EF6\u5185\u5BB9\uFF08\u53EF\u6307\u5B9A\u884C\u53F7\u8303\u56F4\uFF09\uFF1B",
    "- write_file\uFF1A\u521B\u5EFA\u6216\u8986\u76D6\u6587\u4EF6\uFF08\u53EA\u5141\u8BB8\u5DE5\u4F5C\u533A\u5185\uFF0C\u81EA\u52A8\u521B\u5EFA\u7236\u76EE\u5F55\uFF0C\u4E0D\u80FD\u5199 .git\uFF09\uFF1B",
    "- run_command\uFF1A\u5728\u5DE5\u4F5C\u533A\u5185\u8FD0\u884C\u547D\u4EE4\uFF08\u9ED8\u8BA4 60 \u79D2\u8D85\u65F6\uFF0C\u654F\u611F\u73AF\u5883\u53D8\u91CF\u5DF2\u5254\u9664\uFF09\uFF0C\u7528\u4E8E\u8FD0\u884C\u6D4B\u8BD5/\u6784\u5EFA\u3002",
    "",
    "## \u6267\u884C\u8981\u6C42",
    "1. \u53EA\u5728\u5DE5\u4F5C\u533A\u5185\u7684\u4ED3\u5E93\u76EE\u5F55\u4E2D\u4FEE\u6539\u6587\u4EF6\uFF0C\u4E0D\u8981\u8BBF\u95EE\u6216\u4FEE\u6539\u5DE5\u4F5C\u533A\u4EE5\u5916\u7684\u6587\u4EF6\u3002",
    "2. \u5C3D\u91CF\u8FD0\u884C\u4ED3\u5E93\u91CC\u5DF2\u6709\u7684\u6D4B\u8BD5\u6216\u6784\u5EFA\u547D\u4EE4\u9A8C\u8BC1\u6539\u52A8\uFF1B\u5982\u679C\u4ED3\u5E93\u6CA1\u6709\u6D4B\u8BD5\u811A\u672C\uFF0C\u53EF\u4E0D\u8FD0\u884C\u3002",
    "3. \u5B8C\u6210\u540E\u505C\u6B62\u8C03\u7528\u5DE5\u5177\uFF0C\u7528\u7B80\u77ED\u4E2D\u6587\u8BF4\u660E\u6539\u4E86\u4EC0\u4E48\uFF08\u901A\u5E38\u4E00\u6761\u52A9\u624B\u6587\u672C\u6D88\u606F\u5373\u53EF\uFF09\u3002",
    "4. \u4E0D\u8981\u5411\u7528\u6237\u63D0\u95EE\uFF0C\u4E0D\u8981\u66B4\u9732\u4EFB\u4F55\u5BC6\u94A5\u3001\u4EE4\u724C\u6216\u73AF\u5883\u53D8\u91CF\u503C\u3002",
    "5. \u4E0D\u8981\u81EA\u884C\u6267\u884C git commit / git push / \u521B\u5EFA\u5206\u652F\uFF0C\u63D0\u4EA4\u3001\u63A8\u9001\u548C\u521B\u5EFA PR \u7531\u7CFB\u7EDF\u7EDF\u4E00\u5B8C\u6210\u3002"
  );
  if (input.feedback) {
    lines.push("", "## \u7528\u6237\u53CD\u9988\uFF08\u9000\u56DE\u91CD\u8DD1\uFF0C\u8BF7\u91CD\u70B9\u6309\u6B64\u8C03\u6574\uFF09", clip3(input.feedback, 2e3));
  }
  if (input.previousResult?.summary) {
    lines.push(
      "",
      "## \u4E0A\u4E00\u8F6E\u7ED3\u679C",
      clip3(input.previousResult.summary, 2e3),
      ...input.previousResult.prUrls?.length ? [`\u4E0A\u4E00\u8F6E PR\uFF1A${input.previousResult.prUrls.join("\u3001")}`] : []
    );
  }
  return lines.join("\n");
}
var ApiAgentRunner = class {
  constructor(config) {
    this.config = config;
    this.apiKey = config.apiKey?.trim() ?? "";
    this.requestTimeoutMs = config.requestTimeoutMs && config.requestTimeoutMs > 0 ? config.requestTimeoutMs : DEFAULT_API_REQUEST_TIMEOUT_MS;
    this.totalTimeoutMs = config.totalTimeoutMs && config.totalTimeoutMs > 0 ? config.totalTimeoutMs : DEFAULT_API_TOTAL_TIMEOUT_MS;
    this.maxSteps = Math.max(1, config.maxSteps ?? DEFAULT_API_MAX_STEPS);
    this.commandTimeoutMs = config.commandTimeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS;
    this.secrets = [this.apiKey, ...config.secrets ?? []].filter(
      (value) => typeof value === "string" && value.length >= 4
    );
  }
  name = "api";
  apiKey;
  requestTimeoutMs;
  totalTimeoutMs;
  maxSteps;
  commandTimeoutMs;
  secrets;
  sanitize(text2) {
    return sanitizeSecretText(text2, this.secrets);
  }
  log(input, message) {
    const safe = this.sanitize(message).replace(/\s+/g, " ").trim().slice(0, 600);
    if (safe) input.onLog?.(safe);
  }
  summarizeToolCall(name, rawArguments) {
    const parsed = parseToolCallArguments(rawArguments);
    if (!parsed.ok) return "\u53C2\u6570\u4E0D\u662F\u5408\u6CD5 JSON";
    const value = parsed.value;
    if (name === "write_file" || name === "read_file" || name === "list_files") {
      const pathValue = typeof value.path === "string" && value.path ? ` ${value.path}` : "";
      return clip3(this.sanitize(`${name}${pathValue}`), 160);
    }
    if (name === "run_command") {
      const command = typeof value.command === "string" ? value.command : "";
      const cwd = typeof value.cwd === "string" && value.cwd ? `\uFF08\u76EE\u5F55 ${value.cwd}\uFF09` : "";
      return clip3(this.sanitize(`run_command${cwd}\uFF1A${command}`), 160);
    }
    return clip3(this.sanitize(`${name} ${JSON.stringify(value)}`), 160);
  }
  async run(input) {
    const baseUrl = this.config.baseUrl?.trim() ?? "";
    const model = this.config.model?.trim() ?? "";
    if (!baseUrl || !model) {
      throw new AgentConfigurationError(
        "\u6240\u9009\u6A21\u578B\u901A\u9053\u7F3A\u5C11\u63A5\u53E3\u5730\u5740\u6216\u6A21\u578B\u540D\u79F0\uFF0C\u8BF7\u5728\u540E\u53F0\u6A21\u578B\u8BBE\u7F6E\u91CC\u68C0\u67E5\u540E\u91CD\u8BD5\u3002"
      );
    }
    const controller = new AbortController();
    let timedOut = false;
    let externallyCanceled = false;
    const onExternalAbort = () => {
      externallyCanceled = true;
      controller.abort();
    };
    if (input.signal?.aborted) {
      throw new AgentCanceledError();
    }
    input.signal?.addEventListener("abort", onExternalAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.totalTimeoutMs);
    timer.unref?.();
    const toolExecutor = new AgentToolExecutor({
      workspaceDir: input.workspaceDir,
      secrets: this.secrets,
      env: input.env ?? process.env,
      commandTimeoutMs: this.commandTimeoutMs,
      signal: controller.signal,
      ...this.config.runProcessImpl ? { runProcessImpl: this.config.runProcessImpl } : {}
    });
    const messages = [
      { role: "system", content: API_AGENT_SYSTEM_PROMPT },
      { role: "user", content: buildApiAgentPrompt(input) }
    ];
    const tokens = { input: 0, output: 0, total: 0 };
    let usageSeen = false;
    let summary = "";
    let lastAssistantContent = "";
    const checkAbort = () => {
      if (timedOut) {
        throw new AgentTimeoutError(
          `AI \u6267\u884C\u8D85\u65F6\uFF08\u8D85\u8FC7 ${Math.max(1, Math.round(this.totalTimeoutMs / 1e3))} \u79D2\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5`
        );
      }
      if (externallyCanceled || input.signal?.aborted || controller.signal.aborted) {
        throw new AgentCanceledError();
      }
    };
    try {
      this.log(
        input,
        `\u8C03\u7528\u6A21\u578B\u901A\u9053 API \u6267\u884C\u5668\uFF08model=${clip3(this.sanitize(model), 80)}\uFF0C\u6700\u591A ${this.maxSteps} \u6B65\uFF09`
      );
      for (let step = 1; step <= this.maxSteps; step += 1) {
        checkAbort();
        this.log(input, `\u7B2C ${step} \u6B65\uFF1A\u8C03\u7528\u6A21\u578B`);
        let response;
        try {
          response = await chatCompletion({
            baseUrl,
            ...this.apiKey ? { apiKey: this.apiKey } : {},
            model,
            messages,
            tools: API_AGENT_TOOLS,
            toolChoice: "auto",
            temperature: 0.2,
            timeoutMs: this.requestTimeoutMs,
            ...this.config.fetchImpl ? { fetchImpl: this.config.fetchImpl } : {},
            signal: controller.signal
          });
        } catch (error) {
          if (timedOut) {
            throw new AgentTimeoutError(
              `AI \u6267\u884C\u8D85\u65F6\uFF08\u8D85\u8FC7 ${Math.max(1, Math.round(this.totalTimeoutMs / 1e3))} \u79D2\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5`
            );
          }
          if (externallyCanceled || input.signal?.aborted) {
            throw new AgentCanceledError();
          }
          if (error instanceof ModelClientError) {
            if (error.code === "aborted") throw new AgentCanceledError();
            const safe = this.sanitize(error.message).slice(0, 500);
            if (error.code === "config") {
              throw new AgentConfigurationError(`\u6A21\u578B\u901A\u9053\u914D\u7F6E\u4E0D\u6B63\u786E\uFF1A${safe}`);
            }
            if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) {
              throw new AgentConfigurationError(
                `\u6A21\u578B\u901A\u9053\u8C03\u7528\u5931\u8D25\uFF1A${safe}\uFF0C\u8BF7\u5728\u540E\u53F0\u6A21\u578B\u8BBE\u7F6E\u91CC\u68C0\u67E5\u540E\u91CD\u8BD5\u3002`
              );
            }
            throw new Error(safe || "\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
          }
          throw new Error(this.sanitize(errorMessageOf(error)).slice(0, 500) || "\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
        }
        if (response.usage) {
          usageSeen = true;
          tokens.input += response.usage.inputTokens;
          tokens.output += response.usage.outputTokens;
          tokens.total += response.usage.totalTokens;
        } else if (usageSeen) {
          tokens.total = tokens.input + tokens.output;
        }
        const content = this.sanitize((response.content ?? "").trim()).slice(0, 4e3);
        if (content) lastAssistantContent = content;
        if (response.toolCalls.length === 0) {
          this.log(input, `\u7B2C ${step} \u6B65\uFF1A\u6A21\u578B\u8FD4\u56DE\u6700\u7EC8\u7ED3\u679C`);
          summary = content || summary;
          break;
        }
        const assistantCalls = response.toolCalls.map((call) => ({
          id: call.id,
          type: "function",
          function: { name: call.name, arguments: call.arguments }
        }));
        messages.push({
          role: "assistant",
          content: response.content ?? null,
          tool_calls: assistantCalls
        });
        for (const call of response.toolCalls) {
          checkAbort();
          const toolSummary = this.summarizeToolCall(call.name, call.arguments);
          this.log(input, `\u7B2C ${step} \u6B65\uFF1A\u8C03\u7528\u5DE5\u5177 ${toolSummary}`);
          const parsed = parseToolCallArguments(call.arguments);
          if (!parsed.ok) {
            throw new Error(
              `\u6A21\u578B\u8FD4\u56DE\u7684\u5DE5\u5177\u8C03\u7528\u53C2\u6570\u683C\u5F0F\u4E0D\u5BF9\uFF08\u5DE5\u5177\uFF1A${clip3(this.sanitize(call.name), 60)}\uFF09\uFF1A${parsed.error}`
            );
          }
          let result;
          try {
            result = await toolExecutor.execute(call.name, parsed.value);
          } catch (error) {
            if (error instanceof AgentCanceledError) throw error;
            const reason = this.sanitize(errorMessageOf(error)).slice(0, 500);
            throw new Error(
              `\u5DE5\u5177 ${clip3(this.sanitize(call.name), 60)} \u6267\u884C\u5931\u8D25\uFF1A${reason || "\u672A\u77E5\u9519\u8BEF"}`
            );
          }
          const safeResult = this.sanitize(result).slice(0, 2e4);
          this.log(
            input,
            `\u7B2C ${step} \u6B65\uFF1A\u5DE5\u5177 ${clip3(this.sanitize(call.name), 60)} \u5B8C\u6210\uFF08${safeResult.length} \u5B57\u7B26\uFF09`
          );
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            content: safeResult
          });
        }
        if (step === this.maxSteps) {
          throw new Error(
            `AI \u6267\u884C\u8D85\u8FC7\u6700\u5927\u6B65\u6570\uFF08${this.maxSteps} \u6B65\uFF09\u4ECD\u672A\u5B8C\u6210\uFF0C\u8BF7\u62C6\u5206\u4EFB\u52A1\u6216\u7A0D\u540E\u91CD\u8BD5\u3002`
          );
        }
      }
      const finalSummary = (summary || lastAssistantContent || "\u5DF2\u6309\u8981\u6C42\u66F4\u65B0\u4EE3\u7801").trim().slice(0, 4e3);
      return {
        changedRepos: [],
        summary: finalSummary,
        tokens: { input: tokens.input, output: tokens.output, total: tokens.total || tokens.input + tokens.output }
      };
    } finally {
      clearTimeout(timer);
      input.signal?.removeEventListener("abort", onExternalAbort);
    }
  }
};
function readInt2(value, fallback, name, min, max) {
  if (value === void 0 || value.trim() === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`\u73AF\u5883\u53D8\u91CF ${name} \u9700\u8981\u662F ${min}\u2013${max} \u4E4B\u95F4\u7684\u6574\u6570\uFF0C\u5F53\u524D\u503C\u4E0D\u5408\u6CD5\u3002`);
  }
  return parsed;
}
function readOptionalInt(value, name, min, max) {
  if (value === void 0 || value.trim() === "") return void 0;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`\u73AF\u5883\u53D8\u91CF ${name} \u9700\u8981\u662F ${min}\u2013${max} \u4E4B\u95F4\u7684\u6574\u6570\uFF0C\u5F53\u524D\u503C\u4E0D\u5408\u6CD5\u3002`);
  }
  return parsed;
}
function loadWorkerConfig(env = process.env) {
  const databaseUrl = env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("\u7F3A\u5C11 DATABASE_URL\uFF0C\u8BF7\u5728\u4ED3\u5E93\u6839\u76EE\u5F55 .env \u6216 .env.local \u4E2D\u914D\u7F6E PostgreSQL \u8FDE\u63A5\u4E32\u3002");
  }
  const defaultWorkerId = `${os2.hostname()}-${process.pid}-${randomBytes2(3).toString("hex")}`;
  const heartbeatIntervalMs = readOptionalInt(
    env.WORKER_HEARTBEAT_INTERVAL_MS,
    "WORKER_HEARTBEAT_INTERVAL_MS",
    100,
    6e4
  );
  return {
    databaseUrl,
    workerId: env.WORKER_ID?.trim() || defaultWorkerId,
    pollIntervalMs: readInt2(env.WORKER_POLL_INTERVAL_MS, 1e3, "WORKER_POLL_INTERVAL_MS", 100, 6e4),
    leaseSeconds: readInt2(env.WORKER_LEASE_SECONDS, 60, "WORKER_LEASE_SECONDS", 5, 3600),
    retryDelayMs: readInt2(env.WORKER_RETRY_BASE_DELAY_MS, 2e3, "WORKER_RETRY_BASE_DELAY_MS", 0, 6e4),
    ...heartbeatIntervalMs !== void 0 ? { heartbeatIntervalMs } : {},
    gitee: loadGiteeConfig(env),
    agent: loadAgentConfig(env),
    modelKeySecret: resolveModelKeySecret({
      MODEL_KEY_SECRET: env.MODEL_KEY_SECRET,
      SESSION_SECRET: env.SESSION_SECRET
    }).secret
  };
}
async function writeWorkerAudit(pool, entry) {
  await pool.query(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, detail)
     VALUES (NULL, $1, $2, $3, $4::jsonb)`,
    [
      entry.action,
      entry.entityType,
      entry.entityId ?? null,
      JSON.stringify(entry.detail ?? {})
    ]
  );
}
var PROJECT_CHANGED_CHANNEL = "flux_project_changed";
async function notifyProjectChanged(pool, event, log) {
  try {
    await pool.query(`SELECT pg_notify($1, $2)`, [PROJECT_CHANGED_CHANNEL, JSON.stringify(event)]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log?.(`\u63A8\u9001\u9879\u76EE\u53D8\u66F4\u901A\u77E5\u5931\u8D25\uFF1A${message}`);
  }
}
var UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function stackFromTechPlan(techPlan) {
  if (!techPlan || typeof techPlan !== "object") return void 0;
  const stack = techPlan.stack;
  if (!Array.isArray(stack)) return void 0;
  const items = stack.filter((item) => typeof item === "string" && item.trim().length > 0);
  return items.length > 0 ? items : void 0;
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function createProjectProvisionHandler(deps) {
  const settings2 = deps.settings ?? { namespace: "flux-pm" };
  const secrets = deps.secrets ?? [];
  return async ({ job, pool, log }) => {
    const projectIdRaw = typeof job.payload.projectId === "string" ? job.payload.projectId : job.projectId;
    if (!projectIdRaw || !UUID_PATTERN.test(projectIdRaw)) {
      throw new PermanentJobError("\u4EFB\u52A1\u91CC\u7F3A\u5C11\u6709\u6548\u7684\u9879\u76EE\u7F16\u53F7\uFF0C\u65E0\u6CD5\u51C6\u5907\u9879\u76EE\u7A7A\u95F4");
    }
    const projectId = projectIdRaw;
    const projectResult = await pool.query(
      `SELECT id, name, slug, description, product_type, tech_plan
         FROM projects
        WHERE id = $1`,
      [projectId]
    );
    const project = projectResult.rows[0];
    if (!project) {
      throw new PermanentJobError("\u9879\u76EE\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u5220\u9664\uFF0C\u65E0\u6CD5\u51C6\u5907\u9879\u76EE\u7A7A\u95F4");
    }
    if (!deps.client) {
      const message = "\u4EE3\u7801\u4ED3\u5E93\u51C6\u5907\u670D\u52A1\u8FD8\u6CA1\u914D\u7F6E\u597D\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\uFF1B\u9879\u76EE\u53EF\u4EE5\u7EE7\u7EED\u4F7F\u7528\u3002";
      await pool.query(
        `UPDATE projects
            SET repo_status = 'unconfigured', repo_error = $2, updated_at = now()
          WHERE id = $1`,
        [projectId, message]
      );
      log(`\u9879\u76EE ${projectId} \u672A\u914D\u7F6E\u4EE3\u7801\u4ED3\u5E93\u670D\u52A1\uFF0C\u5DF2\u6807\u8BB0\u4E3A\u672A\u914D\u7F6E`);
      throw new PermanentJobError(message);
    }
    const requirementResult = await pool.query(
      `SELECT title, body
         FROM requirements
        WHERE project_id = $1
        ORDER BY created_at ASC, id ASC
        LIMIT 1`,
      [projectId]
    );
    const requirement = requirementResult.rows[0];
    await pool.query(
      `UPDATE projects
          SET repo_status = 'provisioning', repo_error = NULL, updated_at = now()
        WHERE id = $1`,
      [projectId]
    );
    log(`\u5F00\u59CB\u51C6\u5907\u9879\u76EE\u7A7A\u95F4\uFF1A${project.name}\uFF08${project.slug}\uFF09`);
    try {
      const result = await provisionProject(
        deps.client,
        {
          projectId,
          projectName: project.name,
          slug: project.slug,
          description: project.description,
          productType: project.product_type ?? "web",
          stack: stackFromTechPlan(project.tech_plan),
          ...requirement ? { initialRequirement: { title: requirement.title, body: requirement.body } } : {}
        },
        settings2,
        {
          secrets,
          onStep: (step) => log(`\u9879\u76EE ${projectId}\uFF1A${step}`)
        }
      );
      const repos = result.repos.map((repo) => ({
        role: repo.role,
        name: repo.name,
        path: repo.path,
        fullPath: repo.fullPath,
        id: repo.id,
        cloneUrl: repo.cloneUrl ?? `https://gitee.com/${repo.fullPath}.git`,
        webUrl: repo.webUrl ?? `https://gitee.com/${repo.fullPath}`
      }));
      const primaryRepo = repos[0];
      const giteeUrl = primaryRepo ? primaryRepo.webUrl ?? `https://gitee.com/${primaryRepo.fullPath}` : null;
      await pool.query(
        `UPDATE projects
            SET repo_status = 'ready',
                repo_error = NULL,
                gitee_program_id = $2,
                repos = $3::jsonb,
                provisioned_at = now(),
                updated_at = now(),
                gitee_url = COALESCE(NULLIF(gitee_url, ''), $4)
          WHERE id = $1`,
        [projectId, result.programId, JSON.stringify(repos), giteeUrl]
      );
      log(
        `\u9879\u76EE ${projectId} \u9879\u76EE\u7A7A\u95F4\u5DF2\u5C31\u7EEA\uFF1A${repos.length} \u4E2A\u4ED3\u5E93\uFF0C\u521D\u59CB\u9700\u6C42 ${result.issue ? "\u5DF2\u751F\u6210" : "\u672A\u751F\u6210"}`
      );
      return {
        projectId,
        programId: result.programId,
        repos: repos.map((repo) => ({ role: repo.role, fullPath: repo.fullPath, id: repo.id })),
        issueId: result.issue?.id ?? null,
        alreadyProvisioned: result.alreadyProvisioned
      };
    } catch (error) {
      const rawMessage = error instanceof GiteeProvisionError ? error.message : `\u51C6\u5907\u9879\u76EE\u7A7A\u95F4\u65F6\u51FA\u4E86\u70B9\u95EE\u9898\uFF1A${errorMessage(error)}`;
      const humanMessage = sanitizeSecretText(rawMessage, secrets).slice(0, 500);
      await pool.query(
        `UPDATE projects
              SET repo_status = 'failed', repo_error = $2, updated_at = now()
            WHERE id = $1`,
        [projectId, humanMessage]
      ).catch((updateError) => {
        log(`\u8BB0\u5F55\u9879\u76EE\u51C6\u5907\u5931\u8D25\u539F\u56E0\u65F6\u51FA\u9519\uFF1A${sanitizeSecretText(errorMessage(updateError), secrets)}`);
      });
      log(`\u9879\u76EE ${projectId} \u51C6\u5907\u5931\u8D25\uFF1A${humanMessage}`);
      throw new Error(humanMessage);
    }
  };
}
async function resolveCodingBinding(pool, input) {
  const userId = input.userId ?? null;
  const result = await pool.query(
    `SELECT b.id AS binding_id,
            b.scope AS scope,
            b.model AS binding_model,
            b.channel_id AS channel_id,
            c.name AS channel_name,
            c.preset AS channel_preset,
            c.base_url AS channel_base_url,
            c.api_key_encrypted AS channel_api_key_encrypted,
            c.default_model AS channel_default_model,
            c.capabilities AS channel_capabilities,
            c.supports_tools AS channel_supports_tools,
            c.enabled AS channel_enabled,
            c.timeout_ms AS channel_timeout_ms,
            c.owner_user_id AS channel_owner_user_id,
            c.requestable AS channel_requestable
       FROM model_bindings b
       LEFT JOIN model_channels c ON c.id = b.channel_id
      WHERE b.kind = 'coding'
        AND (
          (b.scope = 'task' AND b.scope_id = $1)
          OR (b.scope = 'user' AND b.scope_id = $3)
          OR (b.scope = 'project' AND b.scope_id = $2)
          OR (b.scope = 'global' AND b.scope_id = 'global')
        )
      ORDER BY CASE b.scope WHEN 'task' THEN 0 WHEN 'user' THEN 1 WHEN 'project' THEN 2 ELSE 3 END
      LIMIT 1`,
    [input.taskId ?? null, input.projectId ?? null, userId]
  );
  const row = result.rows[0];
  if (!row) return null;
  const hasChannel = Boolean(row.channel_name && row.channel_base_url);
  const channel = hasChannel ? {
    id: row.channel_id ?? "",
    name: row.channel_name ?? "",
    preset: row.channel_preset ?? null,
    base_url: row.channel_base_url ?? "",
    api_key_encrypted: row.channel_api_key_encrypted ?? null,
    default_model: row.channel_default_model ?? "",
    capabilities: row.channel_capabilities,
    supports_tools: row.channel_supports_tools === true,
    enabled: row.channel_enabled === true,
    timeout_ms: row.channel_timeout_ms ?? null,
    owner_user_id: row.channel_owner_user_id ?? null,
    requestable: row.channel_requestable === true
  } : null;
  let reason = null;
  if (!channel) {
    reason = "channel_missing";
  } else if (!channel.enabled) {
    reason = "channel_disabled";
  } else if (channel.owner_user_id) {
    const ownedByUser = row.scope === "user" && Boolean(userId) && channel.owner_user_id === userId;
    if (!ownedByUser) reason = "not_owner";
  } else if (row.scope === "user") {
    let approved = false;
    if (userId && channel.id) {
      const approvedRows = await pool.query(
        `SELECT 1 FROM model_access_requests
          WHERE user_id = $1 AND channel_id = $2 AND status = 'approved'
          LIMIT 1`,
        [userId, channel.id]
      );
      approved = (approvedRows.rowCount ?? 0) > 0;
    }
    if (!approved) reason = "not_approved";
  }
  const available = reason === null && channel !== null;
  const effectiveModel = channel ? row.binding_model?.trim() || channel.default_model : null;
  return {
    source: row.scope,
    bindingId: row.binding_id,
    bindingModel: row.binding_model ?? null,
    channel,
    effectiveModel,
    available,
    reason,
    supportsTools: channel?.supports_tools === true,
    ownerType: channel?.owner_user_id ? "personal" : "system"
  };
}
var DEFAULT_TEST_TIMEOUT_MS = 12e4;
async function resolveTestCommand(input) {
  const explicit = input.explicitCommand?.trim();
  if (explicit) return explicit;
  if (input.runnerName === "fake") return FAKE_DEFAULT_TEST_COMMAND;
  try {
    const raw = await fs8.readFile(path9.join(input.repoDir, "package.json"), "utf8");
    const pkg = JSON.parse(raw);
    const testScript = pkg.scripts?.test;
    if (typeof testScript === "string" && testScript.trim()) {
      const hasPnpmLock = await fs8.access(path9.join(input.repoDir, "pnpm-lock.yaml")).then(() => true).catch(() => false);
      return hasPnpmLock ? "pnpm test" : "npm test";
    }
  } catch {
  }
  return FAKE_DEFAULT_TEST_COMMAND;
}
var OUTPUT_TAIL_LIMIT = 4e3;
async function runTestCommand(options) {
  const result = await runProcess(options.command, [], {
    cwd: options.cwd,
    env: { ...process.env, ...options.env ?? {}, CI: "1" },
    timeoutMs: options.timeoutMs ?? DEFAULT_TEST_TIMEOUT_MS,
    signal: options.signal,
    shell: true
  });
  const combined = sanitizeSecretText(`${result.stdout}${result.stderr ? `
${result.stderr}` : ""}`, options.secrets ?? []);
  const clean = combined.trim();
  const outputTail = clean.length > OUTPUT_TAIL_LIMIT ? clean.slice(-OUTPUT_TAIL_LIMIT) : clean;
  const passed = !result.timedOut && !result.aborted && result.code === 0;
  const safeCommand = sanitizeSecretText(options.command, options.secrets ?? []);
  return {
    command: safeCommand,
    exitCode: result.code,
    passed,
    outputTail,
    timedOut: result.timedOut,
    aborted: result.aborted
  };
}
function errorMessageOf2(error) {
  return error instanceof Error ? error.message : String(error);
}
function parseRepos(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item) => Boolean(item && typeof item === "object" && typeof item.fullPath === "string")
  );
}
function readPreviousResult(row, saved) {
  const summary = typeof saved?.summary === "string" && saved.summary || row.task_result_summary || void 0;
  const prUrls = [
    ...Array.isArray(saved?.prs) ? saved.prs.map((pr) => pr.url) : [],
    ...row.task_pr_url ? row.task_pr_url.split(",").map((item) => item.trim()) : []
  ].filter(Boolean);
  if (!summary && prUrls.length === 0) return void 0;
  return {
    ...summary ? { summary } : {},
    ...prUrls.length > 0 ? { prUrls: [...new Set(prUrls)] } : {},
    ...row.task_branch_name ? { branchName: row.task_branch_name } : {}
  };
}
function clip4(text2, max) {
  const value = String(text2 ?? "");
  return value.length <= max ? value : value.slice(0, max);
}
function buildPrBody(input) {
  const test = input.testReport;
  const testLines = test ? [
    `- \u547D\u4EE4\uFF1A${test.command || "\uFF08\u672A\u6267\u884C\uFF09"}`,
    `- \u7ED3\u679C\uFF1A${test.passed ? "\u901A\u8FC7" : "\u672A\u901A\u8FC7"}\uFF08\u9000\u51FA\u7801 ${test.exitCode ?? "\u672A\u77E5"}\uFF09`,
    ...test.outputTail ? ["```text", clip4(test.outputTail, 1500), "```"] : []
  ] : ["- \u672A\u6267\u884C\u81EA\u52A8\u6D4B\u8BD5"];
  const lines = [
    `## \u4EFB\u52A1`,
    input.taskTitle,
    "",
    "## \u53D8\u66F4\u8BF4\u660E",
    input.summary || "\u6309\u4EFB\u52A1\u8981\u6C42\u66F4\u65B0\u4E86\u4EE3\u7801\u3002",
    "",
    "## \u5173\u8054\u9700\u6C42",
    input.requirementTitle,
    "",
    "## \u5206\u652F",
    input.branchName,
    "",
    "## \u81EA\u52A8\u5316\u6D4B\u8BD5",
    ...testLines
  ];
  if (input.feedback) {
    lines.push("", "## \u7528\u6237\u53CD\u9988", clip4(input.feedback, 1500));
  }
  return clip4(lines.join("\n"), 6e3);
}
function createTaskRunHandler(deps = {}) {
  const config = deps.config ?? loadAgentConfig(process.env);
  const injectedRunner = deps.runner ?? null;
  const fallbackRunner = injectedRunner ?? createAgentRunner(config);
  const workspaceRoot = path10.resolve(deps.workspaceRoot ?? config.workspaceRoot);
  const testCommand = deps.testCommand ?? config.testCommand;
  const keepWorkspace = deps.keepWorkspace ?? config.keepWorkspace;
  const gitBinary = deps.gitBinary ?? "git";
  const testTimeoutMs = deps.testTimeoutMs ?? DEFAULT_TEST_TIMEOUT_MS;
  const secrets = [
    ...new Set(
      [
        ...deps.secrets ?? [],
        ...agentSecrets(config),
        ...deps.gitee?.secrets ?? [],
        ...deps.gitee?.token ? [deps.gitee.token] : []
      ].filter((value) => typeof value === "string" && value.length > 0)
    )
  ];
  const giteeClient = deps.gitee?.client ?? null;
  const giteeToken = deps.gitee?.token?.trim() || "";
  const handler = {
    async handle(context) {
      const { job, pool, signal } = context;
      const taskIdRaw = typeof job.payload.taskId === "string" ? job.payload.taskId : job.taskId ?? "";
      if (!taskIdRaw) {
        throw new PermanentJobError("\u4EFB\u52A1\u6267\u884C\u53C2\u6570\u91CC\u7F3A\u5C11\u4EFB\u52A1\u7F16\u53F7\uFF0C\u65E0\u6CD5\u5F00\u59CB\u5F00\u53D1\u3002");
      }
      const loadRow = async () => {
        const result = await pool.query(
          `SELECT t.id AS task_id,
                  t.title AS task_title,
                  t.acceptance AS task_acceptance,
                  t.status AS task_status,
                  t.branch_name AS task_branch_name,
                  t.pr_url AS task_pr_url,
                  t.result_summary AS task_result_summary,
                  m.id AS module_id,
                  m.title AS module_title,
                  m.goal AS module_goal,
                  m.scope AS module_scope,
                  r.id AS requirement_id,
                  r.title AS requirement_title,
                  r.body AS requirement_body,
                  r.created_by AS requirement_created_by,
                  p.id AS project_id,
                  p.name AS project_name,
                  p.description AS project_description,
                  p.tech_plan AS project_tech_plan,
                  p.repos AS project_repos,
                  p.repo_status AS project_repo_status
             FROM tasks t
             JOIN modules m ON m.id = t.module_id
             JOIN requirements r ON r.id = m.requirement_id
             JOIN projects p ON p.id = r.project_id
            WHERE t.id = $1`,
          [taskIdRaw]
        );
        return result.rows[0] ?? null;
      };
      const row = await loadRow();
      if (!row) {
        throw new PermanentJobError("\u4EFB\u52A1\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u5220\u9664\uFF0C\u65E0\u6CD5\u5F00\u59CB\u5F00\u53D1\u3002");
      }
      const projectId = row.project_id;
      const taskId = row.task_id;
      const feedback = typeof job.payload.feedback === "string" && job.payload.feedback.trim() ? job.payload.feedback.trim() : void 0;
      if (row.task_status === "pending_acceptance" || row.task_status === "done") {
        throw new PermanentJobError("\u8FD9\u4E2A\u4EFB\u52A1\u5DF2\u7ECF\u5B8C\u6210\u6216\u6B63\u5728\u7B49\u5F85\u9A8C\u6536\uFF0C\u4E0D\u9700\u8981\u91CD\u590D\u6267\u884C\u3002");
      }
      if (row.project_repo_status !== "ready") {
        throw new PermanentJobError(
          "\u9879\u76EE\u7684\u4EE3\u7801\u7A7A\u95F4\u8FD8\u6CA1\u51C6\u5907\u597D\uFF0C\u6682\u65F6\u4E0D\u80FD\u5F00\u59CB\u5F00\u53D1\uFF1B\u8BF7\u5148\u5728\u9879\u76EE\u9875\u7B49\u5B83\u51C6\u5907\u5B8C\u6210\u3002"
        );
      }
      const projectRepos = parseRepos(row.project_repos);
      if (projectRepos.length === 0) {
        throw new PermanentJobError(
          "\u9879\u76EE\u8FD8\u6CA1\u6709\u914D\u7F6E\u4EE3\u7801\u4ED3\u5E93\uFF0C\u6682\u65F6\u4E0D\u80FD\u5F00\u59CB\u5F00\u53D1\uFF1B\u8BF7\u5148\u5728\u9879\u76EE\u9875\u51C6\u5907\u9879\u76EE\u7A7A\u95F4\u3002"
        );
      }
      if (!giteeClient) {
        throw new PermanentJobError(
          "\u4EE3\u7801\u4ED3\u5E93\u670D\u52A1\u8FD8\u6CA1\u914D\u7F6E\u597D\uFF0C\u8BF7\u8054\u7CFB\u7BA1\u7406\u5458\u914D\u7F6E\u540E\u518D\u5F00\u59CB\u5F00\u53D1\u3002"
        );
      }
      if (row.task_status !== "in_progress") {
        await pool.query(
          `UPDATE tasks SET status = 'in_progress', updated_at = now() WHERE id = $1`,
          [taskId]
        );
      }
      const branchName = row.task_branch_name?.trim() || buildTaskBranchName(taskId, row.task_title);
      const logsDir = resolveInside(workspaceRoot, "logs");
      await fs9.mkdir(logsDir, { recursive: true });
      const logPath = resolveInside(
        logsDir,
        `${safePathSegment(taskId.slice(0, 8), "task")}-${safePathSegment(job.id.slice(0, 8), "job")}-${safePathSegment(context.runId.slice(0, 8), "run")}.log`
      );
      await context.updateRun({ logPath });
      let logText = "";
      const sanitize = (text2) => sanitizeSecretText(text2, secrets);
      const log = (message) => {
        const safe = sanitize(message).replace(/\s+/g, " ").trim().slice(0, 2e3);
        if (!safe) return;
        const line2 = `[${(/* @__PURE__ */ new Date()).toISOString()}] ${safe}
`;
        logText += line2;
        if (logText.length > 2e5) logText = logText.slice(-1e5);
        try {
          fsSync.appendFileSync(logPath, line2, "utf8");
        } catch {
        }
        context.log(safe);
      };
      const assertNotCanceled = async () => {
        if (signal.aborted || await context.isCanceled()) {
          throw new JobCanceledError();
        }
      };
      let runner = fallbackRunner;
      if (!injectedRunner) {
        const binding = await resolveCodingBinding(pool, {
          taskId,
          projectId,
          userId: row.requirement_created_by
        });
        if (binding) {
          if (!binding.available || !binding.channel) {
            if (binding.reason === "not_approved") {
              throw new AgentConfigurationError(
                "\u4F60\u7ED1\u5B9A\u7684\u7CFB\u7EDF\u6A21\u578B\u5C1A\u672A\u83B7\u5F97\u7BA1\u7406\u5458\u6279\u51C6\uFF0C\u8BF7\u5728\u300C\u6211\u7684\u6A21\u578B\u300D\u4E2D\u67E5\u770B\u7533\u8BF7\u8FDB\u5EA6\uFF0C\u7B49\u7BA1\u7406\u5458\u901A\u8FC7\u540E\u518D\u91CD\u8BD5\u3002"
              );
            }
            if (binding.reason === "not_owner") {
              throw new AgentConfigurationError(
                "\u4F60\u7ED1\u5B9A\u7684\u4E2A\u4EBA\u6A21\u578B\u4E0D\u53EF\u7528\uFF08\u4E0D\u80FD\u4F7F\u7528\u4ED6\u4EBA\u7684\u6A21\u578B\uFF09\uFF0C\u8BF7\u5728\u300C\u6211\u7684\u6A21\u578B\u300D\u4E2D\u68C0\u67E5\u540E\u91CD\u8BD5\u3002"
              );
            }
            if (binding.source === "user") {
              throw new AgentConfigurationError(
                "\u4F60\u7ED1\u5B9A\u7684\u6A21\u578B\u901A\u9053\u4E0D\u53EF\u7528\u6216\u5DF2\u505C\u7528\uFF0C\u8BF7\u5728\u300C\u6211\u7684\u6A21\u578B\u300D\u4E2D\u68C0\u67E5\u540E\u91CD\u8BD5\u3002"
              );
            }
            throw new AgentConfigurationError(
              binding.reason === "channel_disabled" || binding.reason === "channel_missing" ? "\u6240\u9009\u6A21\u578B\u901A\u9053\u4E0D\u53EF\u7528\u6216\u5DF2\u505C\u7528\uFF0C\u8BF7\u5728\u540E\u53F0\u6A21\u578B\u8BBE\u7F6E\u4E2D\u68C0\u67E5\u540E\u91CD\u8BD5\u3002" : "\u6240\u9009\u6A21\u578B\u901A\u9053\u4E0D\u53EF\u7528\uFF0C\u8BF7\u5728\u540E\u53F0\u6A21\u578B\u8BBE\u7F6E\u4E2D\u68C0\u67E5\u540E\u91CD\u8BD5\u3002"
            );
          }
          if (!binding.supportsTools) {
            throw new AgentConfigurationError(
              binding.source === "user" ? "\u6240\u9009\u6A21\u578B\u4E0D\u652F\u6301\u5DE5\u5177\u8C03\u7528\uFF0C\u4E0D\u80FD\u7528\u4E8E\u81EA\u52A8\u5F00\u53D1\uFF0C\u8BF7\u5728\u300C\u6211\u7684\u6A21\u578B\u300D\u4E2D\u66F4\u6362\u6A21\u578B\u901A\u9053\u3002" : "\u6240\u9009\u6A21\u578B\u4E0D\u652F\u6301\u5DE5\u5177\u8C03\u7528\uFF0C\u4E0D\u80FD\u7528\u4E8E\u81EA\u52A8\u5F00\u53D1\uFF0C\u8BF7\u5728\u540E\u53F0\u6A21\u578B\u8BBE\u7F6E\u4E2D\u66F4\u6362\u6A21\u578B\u901A\u9053\u3002"
            );
          }
          const effectiveModel = binding.effectiveModel?.trim() || "";
          if (!binding.channel.base_url || !effectiveModel) {
            throw new AgentConfigurationError(
              "\u6240\u9009\u6A21\u578B\u901A\u9053\u7F3A\u5C11\u63A5\u53E3\u5730\u5740\u6216\u6A21\u578B\u540D\u79F0\uFF0C\u8BF7\u5728\u540E\u53F0\u6A21\u578B\u8BBE\u7F6E\u91CC\u68C0\u67E5\u540E\u91CD\u8BD5\u3002"
            );
          }
          let apiKey;
          if (binding.channel.api_key_encrypted) {
            try {
              const keySecret = deps.modelKeySecret ?? resolveModelKeySecret(process.env).secret;
              apiKey = decryptSecret(binding.channel.api_key_encrypted, keySecret);
              if (keySecret.length >= 4) secrets.push(keySecret);
            } catch {
              throw new AgentConfigurationError(
                binding.source === "user" ? "\u4F60\u7ED1\u5B9A\u7684\u6A21\u578B\u5BC6\u94A5\u65E0\u6CD5\u89E3\u5BC6\uFF08\u52A0\u5BC6\u53E3\u4EE4\u53EF\u80FD\u5DF2\u53D8\u66F4\uFF09\uFF0C\u8BF7\u5728\u300C\u6211\u7684\u6A21\u578B\u300D\u4E2D\u91CD\u65B0\u4FDD\u5B58\u5BC6\u94A5\u540E\u518D\u8BD5\u3002" : "\u6240\u9009\u6A21\u578B\u901A\u9053\u7684\u5BC6\u94A5\u65E0\u6CD5\u89E3\u5BC6\uFF08\u52A0\u5BC6\u53E3\u4EE4\u53EF\u80FD\u5DF2\u53D8\u66F4\uFF09\uFF0C\u8BF7\u5728\u540E\u53F0\u91CD\u65B0\u4FDD\u5B58\u901A\u9053\u5BC6\u94A5\u540E\u518D\u8BD5\u3002"
              );
            }
          }
          if (apiKey) secrets.push(apiKey);
          const channel = binding.channel;
          runner = new ApiAgentRunner({
            baseUrl: channel.base_url,
            ...apiKey ? { apiKey } : {},
            model: effectiveModel,
            ...channel.timeout_ms ? { requestTimeoutMs: channel.timeout_ms } : {},
            totalTimeoutMs: deps.apiRunnerOptions?.totalTimeoutMs ?? config.timeoutMs,
            maxSteps: deps.apiRunnerOptions?.maxSteps ?? config.maxSteps,
            commandTimeoutMs: deps.apiRunnerOptions?.commandTimeoutMs ?? config.commandTimeoutMs,
            ...deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {},
            ...deps.apiRunnerOptions?.runProcessImpl ? { runProcessImpl: deps.apiRunnerOptions.runProcessImpl } : {},
            secrets: [...secrets]
          });
          log(
            `\u89E3\u6790\u5230${binding.source === "task" ? "\u4EFB\u52A1" : binding.source === "user" ? "\u7528\u6237" : binding.source === "project" ? "\u9879\u76EE" : "\u5168\u5C40"}\u7EA7\u7F16\u7801\u6A21\u578B\u7ED1\u5B9A\uFF1A\u901A\u9053\u300C${channel.name}\u300D\uFF0C\u6A21\u578B ${effectiveModel}`
          );
        }
      }
      let previousSaved = null;
      try {
        const prev = await pool.query(
          `SELECT jr.result
             FROM job_runs jr
             JOIN jobs j ON j.id = jr.job_id
            WHERE j.task_id = $1 AND j.type = 'task-run' AND j.id <> $2
              AND j.status = 'succeeded' AND jr.result IS NOT NULL
            ORDER BY jr.finished_at DESC NULLS LAST, jr.started_at DESC
            LIMIT 1`,
          [taskId, job.id]
        );
        previousSaved = prev.rows[0]?.result ?? null;
      } catch {
        previousSaved = null;
      }
      const previousResult = readPreviousResult(row, previousSaved);
      const runDir = resolveInside(
        workspaceRoot,
        "runs",
        `${safePathSegment(taskId.slice(0, 8), "task")}-${safePathSegment(job.id.slice(0, 8), "job")}-${safePathSegment(context.runId.slice(0, 8), "run")}`
      );
      let testReport = null;
      let prs = [];
      let changedSummaries = [];
      let tokens = null;
      let workspaceCreated = false;
      try {
        await assertNotCanceled();
        await fs9.mkdir(runDir, { recursive: true });
        workspaceCreated = true;
        const reposRoot = resolveInside(runDir, "repos");
        await fs9.mkdir(reposRoot, { recursive: true });
        let askpassPath;
        if (giteeToken) {
          const askpass = await createGitAskpass(runDir);
          askpassPath = askpass.path;
        }
        const gitEnv = buildGitEnv({ askpassPath, token: giteeToken });
        const gitOptions = {
          gitBinary,
          env: gitEnv,
          signal,
          secrets,
          timeoutMs: 3e5
        };
        log(`\u51C6\u5907\u72EC\u7ACB\u5DE5\u4F5C\u533A\u5E76\u514B\u9686 ${projectRepos.length} \u4E2A\u4ED3\u5E93`);
        const workspaces = [];
        const startHeads = /* @__PURE__ */ new Map();
        const baseBranches = /* @__PURE__ */ new Map();
        for (let index2 = 0; index2 < projectRepos.length; index2 += 1) {
          await assertNotCanceled();
          const repo = projectRepos[index2];
          if (!repo) continue;
          const label = repo.path || repo.fullPath;
          const dirName = safePathSegment(
            repo.path || repo.fullPath.split("/").pop() || `repo-${index2 + 1}`,
            `repo-${index2 + 1}`
          );
          const repoDir = resolveInside(reposRoot, dirName);
          const cloneUrl = repo.cloneUrl?.trim() || `https://gitee.com/${repo.fullPath}.git`;
          log(`\u62C9\u53D6\u4ED3\u5E93 ${repo.fullPath}\u2026`);
          await cloneRepo({
            ...gitOptions,
            cwd: reposRoot,
            cloneUrl,
            targetDir: repoDir,
            label
          });
          await assertNotCanceled();
          const checkout = await checkoutTaskBranch({
            ...gitOptions,
            repoDir,
            branchName
          });
          if (checkout.reusedRemoteBranch) {
            log(`\u590D\u7528\u5DF2\u5B58\u5728\u7684\u4EFB\u52A1\u5206\u652F ${branchName}\uFF08\u4ED3\u5E93 ${repo.fullPath}\uFF09`);
          }
          startHeads.set(repo.fullPath, checkout.startHead);
          baseBranches.set(repo.fullPath, checkout.baseBranch);
          workspaces.push({
            repoFullPath: repo.fullPath,
            ...repo.id ? { repoId: repo.id } : {},
            ...repo.role ? { role: repo.role } : {},
            ...repo.name ? { name: repo.name } : {},
            ...repo.path ? { path: repo.path } : {},
            cloneUrl: repo.cloneUrl ?? null,
            webUrl: repo.webUrl ?? null,
            workspaceDir: repoDir,
            baseBranch: checkout.baseBranch
          });
        }
        await assertNotCanceled();
        log(`\u8C03\u7528\u6267\u884C\u5668\uFF08${runner.name}\uFF09\u5904\u7406\u4EFB\u52A1\u300C${row.task_title}\u300D`);
        let agentOutput;
        try {
          agentOutput = await runner.run({
            task: {
              id: taskId,
              title: row.task_title,
              acceptance: row.task_acceptance
            },
            requirement: {
              id: row.requirement_id,
              title: row.requirement_title,
              body: row.requirement_body
            },
            module: {
              id: row.module_id,
              title: row.module_title,
              goal: row.module_goal,
              scope: row.module_scope
            },
            project: {
              id: projectId,
              name: row.project_name,
              description: row.project_description,
              techPlan: row.project_tech_plan,
              repos: projectRepos.map((repo) => ({
                repoFullPath: repo.fullPath,
                repoId: repo.id,
                role: repo.role,
                name: repo.name,
                path: repo.path,
                cloneUrl: repo.cloneUrl ?? null,
                webUrl: repo.webUrl ?? null
              }))
            },
            repos: workspaces,
            workspaceDir: runDir,
            branchName,
            ...feedback ? { feedback } : {},
            ...previousResult ? { previousResult } : {},
            env: process.env,
            signal,
            onLog: (chunk) => log(chunk)
          });
        } catch (error) {
          if (error instanceof AgentCanceledError || signal.aborted) {
            throw new JobCanceledError();
          }
          throw error;
        }
        if (agentOutput.tokens) tokens = agentOutput.tokens;
        log(`\u6267\u884C\u5668\u5B8C\u6210\uFF1A${clip4(agentOutput.summary || "\u5DF2\u8FD4\u56DE\u7ED3\u679C", 300)}`);
        await assertNotCanceled();
        const changedRepos = [];
        for (const repo of workspaces) {
          const startHead = startHeads.get(repo.repoFullPath);
          const baseBranch = baseBranches.get(repo.repoFullPath);
          if (!startHead || !baseBranch) continue;
          const state = await detectRepoChanges({
            ...gitOptions,
            repoDir: repo.workspaceDir,
            startHead
          });
          const ahead = await countCommitsAhead({
            ...gitOptions,
            repoDir: repo.workspaceDir,
            baseBranch
          });
          if (state.changed || ahead > 0) {
            changedRepos.push({
              repo,
              startHead,
              baseBranch,
              hasNewChanges: state.changed
            });
          }
        }
        if (changedRepos.length === 0) {
          throw new Error(
            "AI \u8FD9\u6B21\u6CA1\u6709\u4EA7\u751F\u4EFB\u4F55\u4EE3\u7801\u6539\u52A8\uFF0C\u65E0\u6CD5\u521B\u5EFA\u4EE3\u7801\u5206\u652F\uFF1B\u8BF7\u8865\u5145\u66F4\u660E\u786E\u7684\u8BF4\u660E\u540E\u91CD\u8BD5\u3002"
          );
        }
        changedSummaries = changedRepos.map(({ repo }) => {
          const fromRunner = agentOutput.changedRepos.find(
            (item) => item.repoFullPath.toLowerCase() === repo.repoFullPath.toLowerCase()
          );
          return {
            repoFullPath: repo.repoFullPath,
            summary: fromRunner?.summary || "\u6309\u4EFB\u52A1\u8981\u6C42\u66F4\u65B0\u4E86\u4EE3\u7801"
          };
        });
        await assertNotCanceled();
        const repoResults = [];
        const testEnv = { ...process.env };
        delete testEnv.FLUX_GIT_TOKEN;
        delete testEnv.DEEPSEEK_API_KEY;
        delete testEnv.DSH_API_KEY;
        delete testEnv.GITEE_TOKEN;
        delete testEnv.MODEL_KEY_SECRET;
        delete testEnv.SESSION_SECRET;
        delete testEnv.DATABASE_URL;
        delete testEnv.TEST_DATABASE_URL;
        for (const { repo } of changedRepos) {
          await assertNotCanceled();
          const command = await resolveTestCommand({
            repoDir: repo.workspaceDir,
            runnerName: runner.name,
            explicitCommand: testCommand
          });
          log(`\u8FD0\u884C\u81EA\u52A8\u6D4B\u8BD5\uFF08${repo.path || repo.repoFullPath}\uFF09\uFF1A${command}`);
          const result2 = await runTestCommand({
            command,
            cwd: repo.workspaceDir,
            timeoutMs: testTimeoutMs,
            signal,
            env: testEnv,
            secrets
          });
          if (result2.aborted) throw new JobCanceledError();
          repoResults.push({
            repoFullPath: repo.repoFullPath,
            command: result2.command,
            exitCode: result2.exitCode,
            passed: result2.passed,
            outputTail: result2.outputTail
          });
          if (!result2.passed) {
            testReport = {
              command: result2.command,
              exitCode: result2.exitCode,
              passed: false,
              outputTail: result2.outputTail,
              repoResults
            };
            const tail = clip4(result2.outputTail, 1200);
            const reason = result2.timedOut ? "\u6D4B\u8BD5\u8D85\u65F6" : `\u9000\u51FA\u7801 ${result2.exitCode ?? "\u672A\u77E5"}`;
            const human = `\u6D4B\u8BD5\u6CA1\u901A\u8FC7\uFF1A${repo.path || repo.repoFullPath} \u7684\u81EA\u52A8\u68C0\u67E5\u6CA1\u6709\u901A\u8FC7\uFF08${reason}\uFF09\u3002${tail ? `
${tail}` : ""}`;
            log(`\u6D4B\u8BD5\u6CA1\u901A\u8FC7\uFF08${repo.path || repo.repoFullPath}\uFF09`);
            throw new Error(human);
          }
          log(`\u6D4B\u8BD5\u901A\u8FC7\uFF08${repo.path || repo.repoFullPath}\uFF09`);
        }
        const commandList = [...new Set(repoResults.map((item) => item.command))];
        testReport = {
          command: commandList.join(" && "),
          exitCode: 0,
          passed: true,
          outputTail: repoResults.map((item) => `[${item.repoFullPath}] ${item.outputTail || "ok"}`).join("\n").slice(-4e3),
          repoResults
        };
        await assertNotCanceled();
        for (const { repo, baseBranch } of changedRepos) {
          const commitMessage = `feat: ${clip4(row.task_title, 80)}

${clip4(
            agentOutput.summary || "\u6309\u4EFB\u52A1\u8981\u6C42\u66F4\u65B0\u4EE3\u7801",
            400
          )}`;
          const committed = await commitAll({
            ...gitOptions,
            repoDir: repo.workspaceDir,
            message: commitMessage
          });
          if (committed) {
            log(`\u5DF2\u63D0\u4EA4\u4EE3\u7801\u6539\u52A8\uFF08\u4ED3\u5E93 ${repo.repoFullPath}\uFF09`);
          }
          await assertNotCanceled();
          await pushBranch({
            ...gitOptions,
            repoDir: repo.workspaceDir,
            branchName
          });
          log(`\u5DF2\u63A8\u9001\u5206\u652F ${branchName}\uFF08\u4ED3\u5E93 ${repo.repoFullPath}\uFF0C\u57FA\u4E8E ${baseBranch}\uFF09`);
        }
        prs = [];
        for (const { repo, baseBranch } of changedRepos) {
          await assertNotCanceled();
          const changedSummary = changedSummaries.find(
            (item) => item.repoFullPath === repo.repoFullPath
          );
          const repoSummary = changedSummary?.summary || "\u6309\u4EFB\u52A1\u8981\u6C42\u66F4\u65B0\u4E86\u4EE3\u7801";
          const title = `[\u4EFB\u52A1] ${clip4(row.task_title, 120)}`;
          const body = buildPrBody({
            taskTitle: row.task_title,
            summary: repoSummary,
            requirementTitle: row.requirement_title,
            branchName,
            testReport,
            ...feedback ? { feedback } : {}
          });
          try {
            const ensured = await ensurePullRequest(giteeClient, {
              repoFullPath: repo.repoFullPath,
              ...repo.repoId ? { repoId: repo.repoId } : {},
              head: branchName,
              base: baseBranch,
              title,
              body
            });
            prs.push({
              repoFullPath: repo.repoFullPath,
              url: ensured.pr.url,
              number: ensured.pr.number ?? null,
              title: ensured.pr.title || title,
              state: ensured.pr.state || "opened"
            });
            log(
              ensured.created ? `\u5DF2\u521B\u5EFA PR\uFF08\u4ED3\u5E93 ${repo.repoFullPath}\uFF09` : `\u590D\u7528\u5DF2\u6709 PR\uFF08\u4ED3\u5E93 ${repo.repoFullPath}${ensured.updated ? "\uFF0C\u5DF2\u66F4\u65B0\u6807\u9898/\u6B63\u6587" : ""}\uFF09`
            );
          } catch (error) {
            const reason = sanitize(errorMessageOf2(error)).slice(0, 400);
            throw new Error(`\u521B\u5EFA/\u66F4\u65B0 PR \u5931\u8D25\uFF08\u4ED3\u5E93 ${repo.repoFullPath}\uFF09\uFF1A${reason}`);
          }
        }
        await assertNotCanceled();
        const result = {
          summary: agentOutput.summary,
          testReport,
          prs,
          changedRepos: changedSummaries,
          branchName,
          feedback: feedback ?? null,
          tokens,
          logTail: logText.slice(-4e3),
          logPath
        };
        await context.updateRun({ result, logPath });
        log(`\u4EFB\u52A1\u6267\u884C\u5B8C\u6210\uFF1A${changedRepos.length} \u4E2A\u4ED3\u5E93\u6709\u6539\u52A8\uFF0C\u521B\u5EFA/\u590D\u7528 ${prs.length} \u6761 PR`);
        return result;
      } catch (error) {
        const canceled = error instanceof JobCanceledError || signal.aborted;
        const message = sanitize(errorMessageOf2(error)).slice(0, 2e3);
        if (!canceled) log(`\u4EFB\u52A1\u6267\u884C\u5931\u8D25\uFF1A${message}`);
        const failureResult = {
          summary: null,
          testReport,
          prs,
          changedRepos: changedSummaries,
          branchName,
          feedback: feedback ?? null,
          tokens,
          logTail: logText.slice(-4e3),
          logPath,
          error: canceled ? "\u5DF2\u53D6\u6D88" : message,
          canceled
        };
        try {
          await context.updateRun({
            result: failureResult,
            logPath
          });
        } catch {
        }
        if (canceled) throw new JobCanceledError();
        throw error;
      } finally {
        if (workspaceCreated && !keepWorkspace) {
          await fs9.rm(runDir, { recursive: true, force: true }).catch(() => {
          });
        } else if (workspaceCreated && keepWorkspace) {
          log(`\u5DF2\u4FDD\u7559\u5DE5\u4F5C\u533A\u76EE\u5F55\u7528\u4E8E\u6392\u67E5\uFF1A${runDir}`);
        }
      }
    },
    async onSucceeded(context, rawResult) {
      const result = rawResult ?? {};
      const taskId = typeof context.job.payload.taskId === "string" ? context.job.payload.taskId : context.job.taskId;
      if (!taskId) return;
      const prs = Array.isArray(result.prs) ? result.prs : [];
      const prUrl = prs.map((pr) => pr.url).filter(Boolean).join(",") || null;
      const summary = result.summary ?? null;
      const updated = await context.pool.query(
        `UPDATE tasks t
            SET status = 'pending_acceptance',
                branch_name = $2,
                pr_url = $3,
                result_summary = $4,
                updated_at = now()
           FROM modules m, requirements r
          WHERE t.id = $1 AND m.id = t.module_id AND r.id = m.requirement_id
          RETURNING t.id, r.project_id`,
        [taskId, result.branchName ?? null, prUrl, summary]
      );
      const updatedRow = updated.rows[0];
      if (!updatedRow) {
        throw new Error("\u66F4\u65B0\u4EFB\u52A1\u9A8C\u6536\u72B6\u6001\u5931\u8D25\uFF1A\u4EFB\u52A1\u53EF\u80FD\u5DF2\u88AB\u5220\u9664");
      }
      await writeWorkerAudit(context.pool, {
        action: AUDIT_ACTIONS.TASK_RUN_SUCCESS,
        entityType: "task",
        entityId: taskId,
        detail: {
          projectId: updatedRow.project_id,
          jobId: context.job.id,
          attempt: context.job.attempts,
          branchName: result.branchName ?? null,
          prCount: prs.length,
          prUrls: prs.map((pr) => pr.url),
          testPassed: result.testReport?.passed ?? null,
          changedRepos: (result.changedRepos ?? []).map((item) => item.repoFullPath),
          feedbackProvided: Boolean(result.feedback)
        }
      });
      await notifyProjectChanged(
        context.pool,
        {
          projectId: updatedRow.project_id,
          change: "task_run_succeeded",
          taskId
        },
        (message) => context.log(message)
      );
      context.log(`\u4EFB\u52A1 ${taskId} \u6267\u884C\u6210\u529F\uFF0C\u5DF2\u8FDB\u5165\u7B49\u4F60\u9A8C\u6536`);
    },
    async onFinalFailure(context, error) {
      const taskId = typeof context.job.payload.taskId === "string" ? context.job.payload.taskId : context.job.taskId;
      if (!taskId) return;
      const updated = await context.pool.query(
        `UPDATE tasks t
            SET status = 'blocked', updated_at = now()
           FROM modules m, requirements r
          WHERE t.id = $1 AND t.status = 'in_progress'
            AND m.id = t.module_id AND r.id = m.requirement_id
          RETURNING t.id, r.project_id`,
        [taskId]
      );
      const updatedRow = updated.rows[0];
      if (!updatedRow) return;
      await writeWorkerAudit(context.pool, {
        action: AUDIT_ACTIONS.TASK_RUN_FAILED,
        entityType: "task",
        entityId: taskId,
        detail: {
          projectId: updatedRow.project_id,
          jobId: context.job.id,
          attempts: context.job.attempts,
          maxAttempts: context.job.maxAttempts,
          error: error.slice(0, 500)
        }
      });
      await notifyProjectChanged(
        context.pool,
        {
          projectId: updatedRow.project_id,
          change: "task_run_failed",
          taskId
        },
        (message) => context.log(message)
      );
      context.log(`\u4EFB\u52A1 ${taskId} \u6700\u7EC8\u6267\u884C\u5931\u8D25\uFF0C\u5DF2\u7F6E\u4E3A\u9700\u8981\u91CD\u8BD5/\u5F00\u53D1\u5931\u8D25`);
    },
    async onCanceled(context) {
      const taskId = typeof context.job.payload.taskId === "string" ? context.job.payload.taskId : context.job.taskId;
      if (!taskId) return;
      const updated = await context.pool.query(
        `UPDATE tasks t
            SET status = 'todo', updated_at = now()
           FROM modules m, requirements r
          WHERE t.id = $1 AND t.status = 'in_progress'
            AND m.id = t.module_id AND r.id = m.requirement_id
          RETURNING t.id, r.project_id`,
        [taskId]
      );
      const updatedRow = updated.rows[0];
      if (!updatedRow) return;
      await writeWorkerAudit(context.pool, {
        action: AUDIT_ACTIONS.TASK_RUN_CANCELED,
        entityType: "task",
        entityId: taskId,
        detail: { projectId: updatedRow.project_id, jobId: context.job.id }
      });
      await notifyProjectChanged(
        context.pool,
        {
          projectId: updatedRow.project_id,
          change: "task_run_canceled",
          taskId
        },
        (message) => context.log(message)
      );
    }
  };
  return handler;
}
function errorMessageOf3(error) {
  if (error instanceof Error) return error.message;
  return String(error);
}
async function reapExpiredJobs(pool, log = () => {
}) {
  const result = await pool.query(
    `UPDATE jobs
        SET status = 'failed',
            error = COALESCE(NULLIF(error, ''), '\u4EFB\u52A1\u6267\u884C\u8D85\u65F6\u6216 Worker \u5F02\u5E38\u9000\u51FA\uFF0C\u5DF2\u8FBE\u5230\u6700\u5927\u5C1D\u8BD5\u6B21\u6570\uFF0C\u8BF7\u91CD\u65B0\u5F00\u59CB\u5F00\u53D1\u3002'),
            lease_expires_at = NULL,
            next_attempt_at = NULL,
            updated_at = now()
      WHERE status = 'running'
        AND lease_expires_at IS NOT NULL
        AND lease_expires_at <= now()
        AND attempts >= max_attempts
      RETURNING id, project_id, task_id, type, attempts, max_attempts`
  );
  for (const row of result.rows) {
    if (row.type !== "task-run" || !row.task_id) continue;
    try {
      const updated = await pool.query(
        `UPDATE tasks
            SET status = 'blocked', updated_at = now()
          WHERE id = $1 AND status = 'in_progress'
          RETURNING id`,
        [row.task_id]
      );
      if (updated.rows[0]) {
        await writeWorkerAudit(pool, {
          action: AUDIT_ACTIONS.TASK_RUN_FAILED,
          entityType: "task",
          entityId: row.task_id,
          detail: {
            jobId: row.id,
            projectId: row.project_id,
            attempts: row.attempts,
            maxAttempts: row.max_attempts,
            reason: "lease_expired",
            error: "\u4EFB\u52A1\u6267\u884C\u8D85\u65F6\u6216 Worker \u5F02\u5E38\u9000\u51FA\uFF0C\u5DF2\u81EA\u52A8\u505C\u6B62\uFF0C\u8BF7\u91CD\u65B0\u5F00\u59CB\u5F00\u53D1\u3002"
          }
        });
        if (row.project_id) {
          await notifyProjectChanged(pool, {
            projectId: row.project_id,
            change: "task_run_failed",
            taskId: row.task_id
          });
        }
        log(`\u4EFB\u52A1 ${row.task_id} \u7684 queued/running \u4EFB\u52A1\u79DF\u7EA6\u8FC7\u671F\u4E14\u8FBE\u5230\u6700\u5927\u5C1D\u8BD5\u6B21\u6570\uFF0C\u5DF2\u7F6E\u4E3A blocked`);
      }
    } catch (error) {
      log(`\u5904\u7406\u79DF\u7EA6\u8FC7\u671F\u4EFB\u52A1\u5931\u8D25\uFF1A${sanitizeSecretText(errorMessageOf3(error)).slice(0, 200)}`);
    }
  }
  return result.rows;
}
async function claimNextJob(pool, workerId, leaseSeconds) {
  await reapExpiredJobs(pool);
  const result = await pool.query(
    `UPDATE jobs
        SET status = 'running',
            claimed_by = $1,
            lease_expires_at = now() + ($2 * interval '1 second'),
            attempts = attempts + 1,
            next_attempt_at = NULL,
            updated_at = now()
      WHERE id = (
        SELECT id FROM jobs
         WHERE (
                 (status = 'queued'
                  AND (lease_expires_at IS NULL OR lease_expires_at <= now())
                  AND (next_attempt_at IS NULL OR next_attempt_at <= now()))
              OR (status = 'running'
                  AND lease_expires_at IS NOT NULL
                  AND lease_expires_at <= now())
               )
         ORDER BY created_at ASC, id ASC
         FOR UPDATE SKIP LOCKED
         LIMIT 1
      )
      RETURNING id, project_id, task_id, type, payload, attempts, max_attempts`,
    [workerId, leaseSeconds]
  );
  const row = result.rows[0];
  if (!row) return null;
  await pool.query(
    `UPDATE job_runs
        SET finished_at = COALESCE(finished_at, now()),
            exit_code = COALESCE(exit_code, 1)
      WHERE job_id = $1 AND finished_at IS NULL`,
    [row.id]
  );
  return {
    id: row.id,
    projectId: row.project_id,
    taskId: row.task_id,
    type: row.type,
    payload: row.payload ?? {},
    attempts: row.attempts,
    maxAttempts: row.max_attempts
  };
}
function defaultHandlers(options = {}) {
  return {
    noop: async ({ job, log }) => {
      const sleepRaw = job.payload.sleepMs;
      const sleepMs = typeof sleepRaw === "number" && Number.isFinite(sleepRaw) ? Math.min(Math.max(Math.trunc(sleepRaw), 0), 1e4) : 0;
      if (sleepMs > 0) await new Promise((resolve) => setTimeout(resolve, sleepMs));
      if (job.payload.shouldFail === true) {
        const message = typeof job.payload.failMessage === "string" && job.payload.failMessage.trim() ? job.payload.failMessage : "noop \u4EFB\u52A1\u6309\u8BF7\u6C42\u6807\u8BB0\u4E3A\u5931\u8D25";
        throw new Error(message);
      }
      log(`noop \u4EFB\u52A1\u6267\u884C\u5B8C\u6210\uFF08\u7B2C ${job.attempts} \u6B21\u5C1D\u8BD5\uFF09`);
      return { message: "noop \u5B8C\u6210", attempts: job.attempts };
    },
    health: async ({ pool }) => {
      const result = await pool.query("SELECT now() AS now");
      return { databaseTime: result.rows[0]?.now ?? null };
    },
    "project-provision": createProjectProvisionHandler({
      client: options.provision?.client ?? null,
      settings: options.provision?.settings ?? { namespace: "flux-pm" },
      secrets: options.provision?.secrets ?? []
    }),
    "task-run": createTaskRunHandler(options.taskRun ?? {})
  };
}
function resolveHandler(handler) {
  if (typeof handler === "function") return { handle: handler };
  return handler;
}
async function updateJobRun(pool, runId, patch) {
  if (patch.result !== void 0) {
    await pool.query("UPDATE job_runs SET result = $2::jsonb WHERE id = $1", [
      runId,
      patch.result === null ? null : JSON.stringify(patch.result)
    ]);
  }
  if (patch.logPath !== void 0) {
    await pool.query("UPDATE job_runs SET log_path = $2 WHERE id = $1", [runId, patch.logPath]);
  }
}
async function processJob(pool, workerId, job, handlers = defaultHandlers(), log = (message) => console.log(message), options = {}) {
  const secrets = options.secrets ?? [];
  const leaseSeconds = options.leaseSeconds ?? 60;
  const retryDelayMs = options.retryDelayMs ?? 0;
  const heartbeatIntervalMs = options.heartbeatIntervalMs ?? Math.min(1e4, Math.max(1e3, Math.floor(leaseSeconds * 1e3 / 3)));
  const runResult = await pool.query(
    `INSERT INTO job_runs (job_id, worker_id, started_at)
     VALUES ($1, $2, now())
     RETURNING id`,
    [job.id, workerId]
  );
  const runId = runResult.rows[0]?.id;
  if (!runId) throw new Error("\u521B\u5EFA\u4EFB\u52A1\u8FD0\u884C\u8BB0\u5F55\u5931\u8D25");
  const abortController = new AbortController();
  const externalSignal = options.signal;
  const onExternalAbort = () => abortController.abort();
  if (externalSignal?.aborted) abortController.abort();
  else externalSignal?.addEventListener("abort", onExternalAbort, { once: true });
  const context = {
    job,
    pool,
    log,
    signal: abortController.signal,
    runId,
    workerId,
    updateRun: (patch) => updateJobRun(pool, runId, patch),
    isCanceled: async () => {
      if (abortController.signal.aborted) return true;
      try {
        const current = await pool.query("SELECT status FROM jobs WHERE id = $1", [job.id]);
        return current.rows[0]?.status === "canceled";
      } catch {
        return false;
      }
    }
  };
  let stopped = false;
  let heartbeatInFlight = false;
  const heartbeat = setInterval(() => {
    if (stopped || heartbeatInFlight) return;
    heartbeatInFlight = true;
    void pool.query(
      `UPDATE jobs
            SET lease_expires_at = now() + ($3 * interval '1 second'),
                updated_at = now()
          WHERE id = $1 AND status = 'running' AND claimed_by = $2`,
      [job.id, workerId, leaseSeconds]
    ).then((result) => {
      if ((result.rowCount ?? 0) === 0) abortController.abort();
    }).catch(() => {
    }).finally(() => {
      heartbeatInFlight = false;
    });
  }, heartbeatIntervalMs);
  heartbeat.unref?.();
  const stopHeartbeat = () => {
    stopped = true;
    clearInterval(heartbeat);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  };
  let handlerResult = null;
  let failure = null;
  let permanent = false;
  let canceledFlag = false;
  try {
    const raw2 = handlers[job.type];
    if (!raw2) throw new PermanentJobError(`\u4E0D\u652F\u6301\u7684\u4EFB\u52A1\u7C7B\u578B\uFF1A${job.type}`);
    const handler = resolveHandler(raw2);
    handlerResult = await handler.handle(context);
    if (await context.isCanceled()) {
      throw new JobCanceledError();
    }
    stopHeartbeat();
    const succeeded = await pool.query(
      `UPDATE jobs
          SET status = 'succeeded',
              error = NULL,
              lease_expires_at = NULL,
              next_attempt_at = NULL,
              updated_at = now()
        WHERE id = $1 AND status = 'running'
        RETURNING id`,
      [job.id]
    );
    if (!succeeded.rows[0]) {
      await pool.query("UPDATE job_runs SET finished_at = now(), exit_code = 130 WHERE id = $1", [runId]);
      log(`\u4EFB\u52A1 ${job.id}\uFF08${job.type}\uFF09\u6267\u884C\u671F\u95F4\u5DF2\u88AB\u53D6\u6D88\uFF0C\u672A\u5199\u5165\u6210\u529F\u72B6\u6001`);
      return "canceled";
    }
    await pool.query("UPDATE job_runs SET finished_at = now(), exit_code = 0 WHERE id = $1", [runId]);
    try {
      const resolved2 = resolveHandler(raw2);
      await resolved2.onSucceeded?.(context, handlerResult);
    } catch (hookError) {
      const message = sanitizeSecretText(errorMessageOf3(hookError), secrets).slice(0, 2e3);
      await pool.query("UPDATE job_runs SET exit_code = 1 WHERE id = $1", [runId]);
      await pool.query(
        `UPDATE jobs SET status = 'failed', error = $2, updated_at = now()
          WHERE id = $1 AND status = 'succeeded'`,
        [job.id, message]
      );
      log(`\u4EFB\u52A1 ${job.id}\uFF08${job.type}\uFF09\u6536\u5C3E\u5931\u8D25\uFF1A${message}`);
      return "failed";
    }
    log(`\u4EFB\u52A1 ${job.id}\uFF08${job.type}\uFF09\u6267\u884C\u6210\u529F`);
    return "succeeded";
  } catch (error) {
    const canceled = error instanceof JobCanceledError || abortController.signal.aborted || await context.isCanceled().catch(() => false);
    failure = sanitizeSecretText(errorMessageOf3(error), secrets).slice(0, 2e3);
    permanent = error instanceof PermanentJobError;
    if (canceled) {
      canceledFlag = true;
      permanent = true;
    }
  } finally {
    stopHeartbeat();
  }
  const raw = handlers[job.type];
  const resolved = raw && typeof raw !== "function" ? raw : null;
  if (canceledFlag) {
    await pool.query("UPDATE job_runs SET finished_at = now(), exit_code = 130 WHERE id = $1", [runId]);
    const canceledRow = await pool.query(
      `UPDATE jobs
          SET status = 'canceled',
              error = COALESCE(NULLIF(error, ''), '\u5DF2\u53D6\u6D88'),
              lease_expires_at = NULL,
              next_attempt_at = NULL,
              updated_at = now()
        WHERE id = $1 AND status = 'running'
        RETURNING id`,
      [job.id]
    );
    if (canceledRow.rows[0]) log(`\u4EFB\u52A1 ${job.id}\uFF08${job.type}\uFF09\u5DF2\u53D6\u6D88`);
    try {
      await resolved?.onCanceled?.(context);
    } catch (hookError) {
      log(`\u5904\u7406\u4EFB\u52A1\u53D6\u6D88\u6536\u5C3E\u5931\u8D25\uFF1A${sanitizeSecretText(errorMessageOf3(hookError), secrets).slice(0, 200)}`);
    }
    return "canceled";
  }
  const truncated = failure ?? "\u4EFB\u52A1\u6267\u884C\u5931\u8D25";
  await pool.query("UPDATE job_runs SET finished_at = now(), exit_code = 1 WHERE id = $1", [runId]);
  if (!permanent && job.attempts < job.maxAttempts) {
    const delayMs = Math.min(3e4, Math.max(0, retryDelayMs) * 2 ** Math.max(0, job.attempts - 1));
    const nextAttemptAt = delayMs > 0 ? new Date(Date.now() + delayMs) : null;
    const requeued = await pool.query(
      `UPDATE jobs
          SET status = 'queued',
              error = $2,
              lease_expires_at = NULL,
              next_attempt_at = $3,
              updated_at = now()
        WHERE id = $1 AND status = 'running'
        RETURNING id`,
      [job.id, truncated, nextAttemptAt]
    );
    if (!requeued.rows[0]) {
      await pool.query("UPDATE job_runs SET exit_code = 130 WHERE id = $1", [runId]);
      return "canceled";
    }
    log(
      `\u4EFB\u52A1 ${job.id}\uFF08${job.type}\uFF09\u7B2C ${job.attempts}/${job.maxAttempts} \u6B21\u5931\u8D25\uFF0C\u5DF2\u91CD\u65B0\u6392\u961F${delayMs > 0 ? `\uFF08${delayMs}ms \u540E\u91CD\u8BD5\uFF09` : ""}\uFF1A${truncated}`
    );
    return "requeued";
  }
  const failedRow = await pool.query(
    `UPDATE jobs
        SET status = 'failed',
            error = $2,
            lease_expires_at = NULL,
            next_attempt_at = NULL,
            updated_at = now()
      WHERE id = $1 AND status = 'running'
      RETURNING id`,
    [job.id, truncated]
  );
  if (!failedRow.rows[0]) {
    await pool.query("UPDATE job_runs SET exit_code = 130 WHERE id = $1", [runId]);
    return "canceled";
  }
  try {
    await resolved?.onFinalFailure?.(context, truncated);
  } catch (hookError) {
    log(`\u8BB0\u5F55\u4EFB\u52A1\u6700\u7EC8\u5931\u8D25\u72B6\u6001\u65F6\u51FA\u9519\uFF1A${sanitizeSecretText(errorMessageOf3(hookError), secrets).slice(0, 200)}`);
  }
  log(
    `\u4EFB\u52A1 ${job.id}\uFF08${job.type}\uFF09\u5931\u8D25\uFF0C${permanent ? "\u5C5E\u4E8E\u4E0D\u53EF\u91CD\u8BD5\u9519\u8BEF" : `\u5DF2\u8FBE\u5230\u6700\u5927\u5C1D\u8BD5\u6B21\u6570 ${job.maxAttempts}`}\uFF1A${truncated}`
  );
  return "failed";
}
function shortText(text2, max = 200) {
  const normalized = text2.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1)}\u2026`;
}
async function writeSystemAudit(client, entry) {
  await client.query(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, detail)
     VALUES (NULL, $1, $2, $3, $4::jsonb)`,
    [entry.action, entry.entityType, entry.entityId, JSON.stringify(entry.detail)]
  );
}
async function loadReviewerRecipients(client, projectId) {
  const result = await client.query(
    `SELECT p.owner_id AS user_id FROM projects p WHERE p.id = $1
     UNION
     SELECT pr.user_id
       FROM project_reviewers pr
       JOIN project_members pm
         ON pm.project_id = pr.project_id AND pm.user_id = pr.user_id
      WHERE pr.project_id = $1 AND pm.role IN ('owner', 'editor')
     UNION
     SELECT pm.user_id
       FROM project_members pm
      WHERE pm.project_id = $1 AND pm.role = 'owner'`,
    [projectId]
  );
  return result.rows.map((row) => row.user_id).filter(Boolean);
}
async function insertNotifications(client, projectId, notification, excludeUserIds = []) {
  const exclude = new Set(excludeUserIds);
  const recipients = [...new Set(notification.userIds)].filter((id) => id && !exclude.has(id));
  if (recipients.length === 0) return false;
  for (const userId of recipients) {
    await client.query(
      `INSERT INTO notifications (user_id, project_id, type, title, body, link)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
      [
        userId,
        projectId,
        notification.type,
        notification.title.slice(0, 200),
        notification.body,
        JSON.stringify(notification.link)
      ]
    );
  }
  return true;
}
async function latestTaskError(client, taskId) {
  const result = await client.query(
    `SELECT error FROM jobs
      WHERE task_id = $1 AND type = 'task-run'
      ORDER BY created_at DESC, id DESC
      LIMIT 1`,
    [taskId]
  );
  const error = result.rows[0]?.error;
  return error && error.trim() ? shortText(error, 160) : null;
}
async function orchestrateProject(pool, projectId, log = () => {
}) {
  const client = await pool.connect();
  let result = null;
  try {
    await client.query("BEGIN");
    const projectRows = await client.query(
      `SELECT id, name, owner_id, run_state, auto_paused, waiting_module_id,
              waiting_task_id, run_error
         FROM projects
        WHERE id = $1
        FOR UPDATE`,
      [projectId]
    );
    const project = projectRows.rows[0];
    if (!project) {
      await client.query("ROLLBACK");
      return null;
    }
    const oldRunState = project.run_state ?? "planning";
    const oldWaitingModuleId = project.waiting_module_id ?? null;
    const oldWaitingTaskId = project.waiting_task_id ?? null;
    const oldRunError = project.run_error ?? null;
    let desired = {
      runState: oldRunState,
      waitingModuleId: oldWaitingModuleId,
      waitingTaskId: oldWaitingTaskId,
      runError: oldRunError
    };
    let enqueuedJobId = null;
    let reason = "unchanged";
    let pendingNotification = null;
    let doneAlreadyNotified = false;
    const MAX_STEPS = 100;
    for (let step = 0; step < MAX_STEPS; step += 1) {
      if (project.auto_paused) {
        desired = {
          runState: "paused",
          waitingModuleId: oldWaitingModuleId,
          waitingTaskId: oldWaitingTaskId,
          runError: oldRunError
        };
        reason = "auto_paused";
        break;
      }
      const triage = await client.query(
        `SELECT 1 FROM idea_triages
          WHERE project_id = $1 AND status = 'pending_decision'
          LIMIT 1`,
        [projectId]
      );
      if (triage.rows[0]) {
        desired = {
          runState: "waiting_decision",
          waitingModuleId: oldWaitingModuleId,
          waitingTaskId: null,
          runError: null
        };
        reason = "pending_decision";
        break;
      }
      const activeJob = await client.query(
        `SELECT id, task_id FROM jobs
          WHERE project_id = $1 AND type = 'task-run' AND status IN ('queued', 'running')
          ORDER BY created_at DESC, id DESC
          LIMIT 1`,
        [projectId]
      );
      if (activeJob.rows[0]) {
        desired = {
          runState: "running",
          waitingModuleId: null,
          waitingTaskId: null,
          runError: null
        };
        reason = "active_job";
        break;
      }
      const requirementRows = await client.query(
        `SELECT id, project_id, title, status, queue_order
           FROM requirements
          WHERE project_id = $1 AND status = 'in_progress'
          ORDER BY queue_order ASC, created_at ASC, id ASC
          LIMIT 1`,
        [projectId]
      );
      const requirement = requirementRows.rows[0];
      if (requirement) {
        const moduleRows = await client.query(
          `SELECT id, requirement_id, title, status, sort_order
             FROM modules
            WHERE requirement_id = $1 AND status <> 'archived'
            ORDER BY sort_order ASC, created_at ASC, id ASC`,
          [requirement.id]
        );
        const modules2 = moduleRows.rows;
        let moduleAdvanced = false;
        let stopped = false;
        for (let index2 = 0; index2 < modules2.length; index2 += 1) {
          const module = modules2[index2];
          if (!module || module.status === "done") continue;
          const taskRows = await client.query(
            `SELECT id, module_id, title, status, review_feedback
               FROM tasks
              WHERE module_id = $1
              ORDER BY created_at ASC, id ASC`,
            [module.id]
          );
          const moduleTasks = taskRows.rows;
          if (moduleTasks.length === 0) {
            await client.query(
              `UPDATE modules SET status = 'done', updated_at = now() WHERE id = $1`,
              [module.id]
            );
            module.status = "done";
            await writeSystemAudit(client, {
              action: AUDIT_ACTIONS.MODULE_DONE,
              entityType: "module",
              entityId: module.id,
              detail: {
                projectId,
                moduleId: module.id,
                requirementId: requirement.id,
                via: "orchestrator",
                empty: true
              }
            });
            moduleAdvanced = true;
            continue;
          }
          const blockedTask = moduleTasks.find((task) => task.status === "blocked");
          if (blockedTask) {
            const errorDetail = await latestTaskError(client, blockedTask.id);
            const runError = errorDetail ? `\u4EFB\u52A1\u300C${shortText(blockedTask.title, 40)}\u300D\u5F00\u53D1\u5361\u4F4F\u4E86\uFF1A${errorDetail}\uFF0C\u9700\u8981\u91CD\u8BD5\u6216\u8C03\u6574\u540E\u518D\u7EE7\u7EED\u3002` : `\u4EFB\u52A1\u300C${shortText(blockedTask.title, 40)}\u300D\u5F00\u53D1\u5361\u4F4F\u4E86\uFF0C\u9700\u8981\u91CD\u8BD5\u6216\u8C03\u6574\u540E\u518D\u7EE7\u7EED\u3002`;
            desired = {
              runState: "blocked",
              waitingModuleId: null,
              waitingTaskId: blockedTask.id,
              runError
            };
            if (blockedTask.id !== oldWaitingTaskId) {
              const recipients = await loadReviewerRecipients(client, projectId);
              pendingNotification = {
                userIds: recipients,
                type: "task_blocked",
                title: `\u4EFB\u52A1\u300C${shortText(blockedTask.title, 40)}\u300D\u5361\u4F4F\u4E86`,
                body: runError,
                link: {
                  projectId,
                  entityType: "task",
                  entityId: blockedTask.id,
                  taskId: blockedTask.id,
                  moduleId: module.id,
                  requirementId: requirement.id
                }
              };
            }
            reason = "task_blocked";
            stopped = true;
            break;
          }
          const interruptedTask = moduleTasks.find((task) => task.status === "in_progress");
          if (interruptedTask) {
            const runError = `\u4EFB\u52A1\u300C${shortText(interruptedTask.title, 40)}\u300D\u6267\u884C\u4E2D\u65AD\u4E86\uFF08\u6CA1\u6709\u6B63\u5728\u8FD0\u884C\u7684\u5F00\u53D1\u4EFB\u52A1\uFF09\uFF0C\u9700\u8981\u91CD\u8BD5\u540E\u518D\u7EE7\u7EED\u3002`;
            await client.query(
              `UPDATE tasks SET status = 'blocked', updated_at = now()
                WHERE id = $1 AND status = 'in_progress'`,
              [interruptedTask.id]
            );
            await writeSystemAudit(client, {
              action: AUDIT_ACTIONS.TASK_RUN_FAILED,
              entityType: "task",
              entityId: interruptedTask.id,
              detail: {
                projectId,
                taskId: interruptedTask.id,
                moduleId: module.id,
                requirementId: requirement.id,
                reason: "in_progress_without_job",
                error: runError
              }
            });
            desired = {
              runState: "blocked",
              waitingModuleId: null,
              waitingTaskId: interruptedTask.id,
              runError
            };
            if (interruptedTask.id !== oldWaitingTaskId) {
              const recipients = await loadReviewerRecipients(client, projectId);
              pendingNotification = {
                userIds: recipients,
                type: "task_blocked",
                title: `\u4EFB\u52A1\u300C${shortText(interruptedTask.title, 40)}\u300D\u5361\u4F4F\u4E86`,
                body: runError,
                link: {
                  projectId,
                  entityType: "task",
                  entityId: interruptedTask.id,
                  taskId: interruptedTask.id,
                  moduleId: module.id,
                  requirementId: requirement.id
                }
              };
            }
            reason = "task_interrupted";
            stopped = true;
            break;
          }
          const todoTask = moduleTasks.find((task) => task.status === "todo");
          if (todoTask) {
            const feedback = todoTask.review_feedback && todoTask.review_feedback.trim() ? todoTask.review_feedback.trim() : null;
            const payload = {
              taskId: todoTask.id,
              projectId,
              ...feedback ? { feedback } : {}
            };
            const jobInserted = await client.query(
              `INSERT INTO jobs (project_id, task_id, type, payload, status, max_attempts)
               VALUES ($1, $2, 'task-run', $3::jsonb, 'queued', 3)
               RETURNING id`,
              [projectId, todoTask.id, JSON.stringify(payload)]
            );
            const jobId = jobInserted.rows[0]?.id ?? null;
            if (!jobId) throw new Error("\u7F16\u6392\u5668\u521B\u5EFA task-run job \u5931\u8D25");
            enqueuedJobId = jobId;
            await client.query(
              `UPDATE tasks SET status = 'in_progress', updated_at = now() WHERE id = $1`,
              [todoTask.id]
            );
            await client.query(
              `UPDATE modules SET status = 'in_progress', updated_at = now()
                WHERE id = $1 AND status = 'planned'`,
              [module.id]
            );
            await writeSystemAudit(client, {
              action: AUDIT_ACTIONS.TASK_START,
              entityType: "task",
              entityId: todoTask.id,
              detail: {
                projectId,
                taskId: todoTask.id,
                moduleId: module.id,
                requirementId: requirement.id,
                jobId,
                fromStatus: "todo",
                created: true,
                reused: false,
                auto: true,
                feedbackProvided: Boolean(feedback)
              }
            });
            desired = {
              runState: "running",
              waitingModuleId: null,
              waitingTaskId: null,
              runError: null
            };
            reason = "enqueued";
            log(`\u9879\u76EE ${projectId} \u81EA\u52A8\u5165\u961F\u4EFB\u52A1\u300C${shortText(todoTask.title, 30)}\u300D\uFF08job ${jobId}\uFF09`);
            stopped = true;
            break;
          }
          const pendingTasks = moduleTasks.filter((task) => task.status === "pending_acceptance");
          if (pendingTasks.length > 0) {
            if (module.status !== "done") {
              await client.query(
                `UPDATE modules SET status = 'in_progress', updated_at = now()
                  WHERE id = $1 AND status = 'planned'`,
                [module.id]
              );
            }
            desired = {
              runState: "waiting_acceptance",
              waitingModuleId: module.id,
              waitingTaskId: null,
              runError: null
            };
            if (module.id !== oldWaitingModuleId) {
              const recipients = await loadReviewerRecipients(client, projectId);
              const stageIndex = Math.max(1, index2 + 1);
              pendingNotification = {
                userIds: recipients,
                type: "stage_acceptance_ready",
                title: `\u7B2C ${stageIndex} \u9636\u6BB5\u505A\u5B8C\u4E86\uFF0C\u7B49\u4F60\u9A8C\u6536`,
                body: `\u9700\u6C42\u300C${shortText(requirement.title, 40)}\u300D\u7684\u9636\u6BB5\u300C${shortText(module.title, 40)}\u300D\u5DF2\u5B8C\u6210 ${pendingTasks.length} \u4E2A\u4EFB\u52A1\uFF0C\u7B49\u4F60\u9A8C\u6536\u3002`,
                link: {
                  projectId,
                  entityType: "module",
                  entityId: module.id,
                  moduleId: module.id,
                  requirementId: requirement.id
                }
              };
            }
            reason = "waiting_acceptance";
            stopped = true;
            break;
          }
          if (moduleTasks.every((task) => task.status === "done")) {
            await client.query(
              `UPDATE modules SET status = 'done', updated_at = now() WHERE id = $1`,
              [module.id]
            );
            module.status = "done";
            await writeSystemAudit(client, {
              action: AUDIT_ACTIONS.MODULE_DONE,
              entityType: "module",
              entityId: module.id,
              detail: {
                projectId,
                moduleId: module.id,
                requirementId: requirement.id,
                via: "orchestrator"
              }
            });
            moduleAdvanced = true;
            continue;
          }
          desired = {
            runState: "blocked",
            waitingModuleId: null,
            waitingTaskId: null,
            runError: `\u9636\u6BB5\u300C${shortText(module.title, 40)}\u300D\u5B58\u5728\u65E0\u6CD5\u8BC6\u522B\u7684\u4EFB\u52A1\u72B6\u6001\uFF0C\u9700\u8981\u4EBA\u5DE5\u68C0\u67E5\u3002`
          };
          reason = "unknown_task_state";
          stopped = true;
          break;
        }
        if (stopped) break;
        const allModulesDone = modules2.length === 0 || modules2.every((module) => module.status === "done");
        if (allModulesDone) {
          await client.query(
            `UPDATE requirements SET status = 'done', updated_at = now()
              WHERE id = $1 AND status = 'in_progress'`,
            [requirement.id]
          );
          await writeSystemAudit(client, {
            action: AUDIT_ACTIONS.REQUIREMENT_DONE,
            entityType: "requirement",
            entityId: requirement.id,
            detail: {
              projectId,
              requirementId: requirement.id,
              via: "orchestrator",
              modulesDone: true
            }
          });
          continue;
        }
        if (moduleAdvanced) {
          continue;
        }
        reason = "no_progress";
        break;
      }
      const summary = await client.query(
        `SELECT
           EXISTS(SELECT 1 FROM requirements WHERE project_id = $1 AND status IN ('draft', 'pending_review', 'pending_acceptance')) AS pending_req,
           EXISTS(SELECT 1 FROM ideas WHERE project_id = $1 AND status IN ('new', 'clarifying', 'waiting_answer')) AS pending_idea,
           EXISTS(SELECT 1 FROM requirements WHERE project_id = $1 AND status = 'done') AS has_done`,
        [projectId]
      );
      const flags = summary.rows[0];
      if (flags?.pending_req || flags?.pending_idea) {
        desired = {
          runState: "planning",
          waitingModuleId: null,
          waitingTaskId: null,
          runError: null
        };
        reason = "planning";
        break;
      }
      if (flags?.has_done) {
        desired = {
          runState: "done",
          waitingModuleId: null,
          waitingTaskId: null,
          runError: null
        };
        reason = "all_done";
        if (oldRunState !== "done") {
          const existingDone = await client.query(
            `SELECT 1 FROM notifications
              WHERE project_id = $1 AND type = 'project_done'
              LIMIT 1`,
            [projectId]
          );
          doneAlreadyNotified = Boolean(existingDone.rows[0]);
          if (!doneAlreadyNotified) {
            const recipients = await loadReviewerRecipients(client, projectId);
            pendingNotification = {
              userIds: recipients,
              type: "project_done",
              title: "\u9879\u76EE\u5168\u90E8\u5B8C\u6210",
              body: `\u9879\u76EE\u300C${shortText(project.name, 40)}\u300D\u6240\u6709\u5DF2\u786E\u8BA4\u9700\u6C42\u90FD\u5DF2\u5B8C\u6210\uFF0C\u53EF\u4EE5\u67E5\u770B\u4EA4\u4ED8\u7ED3\u679C\u6216\u8865\u5145\u65B0\u60F3\u6CD5\u3002`,
              link: { projectId, entityType: "project", entityId: projectId }
            };
          }
        }
        break;
      }
      desired = {
        runState: "planning",
        waitingModuleId: null,
        waitingTaskId: null,
        runError: null
      };
      reason = "empty_planning";
      break;
    }
    if (reason === "unchanged") reason = "max_steps";
    const changed = desired.runState !== oldRunState || desired.waitingModuleId !== oldWaitingModuleId || desired.waitingTaskId !== oldWaitingTaskId || desired.runError !== oldRunError;
    let notified = false;
    if (changed) {
      await client.query(
        `UPDATE projects
            SET run_state = $2,
                waiting_module_id = $3,
                waiting_task_id = $4,
                run_error = $5,
                run_updated_at = now(),
                updated_at = now()
          WHERE id = $1`,
        [
          projectId,
          desired.runState,
          desired.waitingModuleId,
          desired.waitingTaskId,
          desired.runError
        ]
      );
      await writeSystemAudit(client, {
        action: AUDIT_ACTIONS.PROJECT_RUN_STATE,
        entityType: "project",
        entityId: projectId,
        detail: {
          projectId,
          from: oldRunState,
          to: desired.runState,
          fromLabel: RUN_STATE_LABELS[oldRunState] ?? oldRunState,
          toLabel: RUN_STATE_LABELS[desired.runState] ?? desired.runState,
          waitingModuleId: desired.waitingModuleId,
          waitingTaskId: desired.waitingTaskId,
          reason,
          auto: true
        }
      });
    }
    if (pendingNotification) {
      notified = await insertNotifications(client, projectId, pendingNotification);
    }
    if (changed) {
      await client.query(`SELECT pg_notify($1, $2)`, [
        "flux_project_changed",
        JSON.stringify({
          projectId,
          change: "run_state_changed",
          runState: desired.runState,
          ...notified ? { notificationCreated: true } : {},
          ...desired.waitingModuleId ? { moduleId: desired.waitingModuleId } : {},
          ...desired.waitingTaskId ? { taskId: desired.waitingTaskId } : {}
        })
      ]);
    }
    result = {
      projectId,
      runState: desired.runState,
      autoPaused: Boolean(project.auto_paused),
      waitingModuleId: desired.waitingModuleId,
      waitingTaskId: desired.waitingTaskId,
      runError: desired.runError,
      changed,
      enqueuedJobId,
      notified,
      reason
    };
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {
    });
    throw error;
  } finally {
    client.release();
  }
}
async function orchestrateProjects(pool, log = () => {
}) {
  const result = await pool.query(
    `SELECT p.id
       FROM projects p
      WHERE p.status = 'active'
        AND (
          p.auto_paused = true
          OR p.run_state <> 'planning'
          OR EXISTS (
            SELECT 1 FROM requirements r
             WHERE r.project_id = p.id AND r.status = 'in_progress'
          )
          OR (
            p.run_state = 'planning'
            AND EXISTS (
              SELECT 1 FROM requirements r2
               WHERE r2.project_id = p.id AND r2.status = 'done'
            )
            AND NOT EXISTS (
              SELECT 1 FROM requirements r3
               WHERE r3.project_id = p.id
                 AND r3.status IN ('in_progress', 'pending_review', 'draft', 'pending_acceptance')
            )
          )
          OR EXISTS (
            SELECT 1 FROM jobs j
             WHERE j.project_id = p.id AND j.type = 'task-run'
               AND j.status IN ('queued', 'running')
          )
          OR EXISTS (
            SELECT 1 FROM idea_triages t
             WHERE t.project_id = p.id AND t.status = 'pending_decision'
          )
        )
      ORDER BY p.updated_at ASC, p.id ASC`
  );
  const outcomes = [];
  for (const row of result.rows) {
    try {
      const outcome = await orchestrateProject(pool, row.id, log);
      if (outcome) outcomes.push(outcome);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log(`\u81EA\u52A8\u63A8\u8FDB\u9879\u76EE ${row.id} \u5931\u8D25\uFF1A${message}`);
    }
  }
  return outcomes;
}
async function runWorkerOnce(pool, config, handlers = defaultHandlers(), log = (message) => console.log(message), processOptions = {}) {
  const job = await claimNextJob(pool, config.workerId, config.leaseSeconds);
  if (!job) return null;
  log(`\u8BA4\u9886\u4EFB\u52A1 ${job.id}\uFF08${job.type}\uFF0C\u7B2C ${job.attempts}/${job.maxAttempts} \u6B21\uFF09`);
  return processJob(pool, config.workerId, job, handlers, log, {
    retryDelayMs: config.retryDelayMs,
    leaseSeconds: config.leaseSeconds,
    ...config.heartbeatIntervalMs !== void 0 ? { heartbeatIntervalMs: config.heartbeatIntervalMs } : {},
    ...processOptions
  });
}
function sleep(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
async function runWorkerLoop(options) {
  const { pool, config, signal } = options;
  const log = options.log ?? ((message) => console.log(message));
  const handlers = options.handlers ?? defaultHandlers();
  log(
    `Worker ${config.workerId} \u5DF2\u542F\u52A8\uFF0C\u8F6E\u8BE2\u95F4\u9694 ${config.pollIntervalMs}ms\uFF0C\u79DF\u7EA6 ${config.leaseSeconds}s\uFF0C\u6267\u884C\u5668 ${config.agent.runner}`
  );
  while (!signal?.aborted) {
    try {
      await orchestrateProjects(pool, log);
    } catch (error) {
      log(`\u81EA\u52A8\u63A8\u8FDB\u9879\u76EE\u51FA\u9519\uFF1A${error instanceof Error ? error.message : String(error)}`);
    }
    if (signal?.aborted) break;
    let outcome = null;
    try {
      outcome = await runWorkerOnce(
        pool,
        config,
        handlers,
        log,
        options.processOptions ?? {}
      );
    } catch (error) {
      log(`\u8BA4\u9886\u6216\u5904\u7406\u4EFB\u52A1\u51FA\u9519\uFF1A${error instanceof Error ? error.message : String(error)}`);
    }
    if (outcome !== null) continue;
    if (signal?.aborted) break;
    await sleep(config.pollIntervalMs, signal);
  }
  log(`Worker ${config.workerId} \u5DF2\u505C\u6B62\u8F6E\u8BE2`);
}
async function main() {
  loadEnvFiles();
  const config = loadWorkerConfig(process.env);
  const { pool } = createDatabase(config.databaseUrl, { max: 3 });
  const giteeStatus = getGiteeSetupStatus(config.gitee);
  let giteeClient = null;
  const useFake = process.env.GITEE_CLIENT?.trim().toLowerCase() === "fake";
  if (useFake) {
    giteeClient = new FakeGiteeClient({ namespace: config.gitee.namespace || "flux-pm" });
    console.log("Worker \u4F7F\u7528 FakeGiteeClient\uFF08\u4EC5\u672C\u5730\u6F14\u793A/\u6D4B\u8BD5\uFF0C\u4E0D\u53D1\u8D77\u771F\u5B9E\u7F51\u7EDC\u8BF7\u6C42\uFF09");
  } else if (giteeStatus.configured) {
    giteeClient = new HttpGiteeClient(config.gitee);
    console.log("Worker \u5DF2\u542F\u7528\u4EE3\u7801\u4ED3\u5E93\u9002\u914D\u5668\uFF08Gitee \u4F01\u4E1A API\uFF09");
  } else {
    console.log(`Worker \u672A\u542F\u7528\u4EE3\u7801\u4ED3\u5E93\u51C6\u5907\uFF08\u7F3A\u5C11\uFF1A${giteeStatus.missing.join("\u3001")}\uFF09`);
  }
  const secrets = [
    ...config.gitee.token ? [config.gitee.token] : [],
    ...agentSecrets(config.agent),
    config.modelKeySecret
  ].filter((value) => Boolean(value));
  console.log(
    `Worker \u6267\u884C\u5668\uFF1A${config.agent.runner}\uFF0C\u5DE5\u4F5C\u533A\u6839\u76EE\u5F55\uFF1A${config.agent.workspaceRoot}\uFF0C\u8D85\u65F6 ${config.agent.timeoutMs}ms`
  );
  const handlers = defaultHandlers({
    provision: {
      client: giteeClient,
      settings: {
        namespace: config.gitee.namespace || "flux-pm",
        ownerId: config.gitee.ownerId || void 0,
        reqTypeId: config.gitee.reqTypeId || void 0,
        designReviewStateId: config.gitee.designReviewStateId || void 0
      },
      secrets: config.gitee.token ? [config.gitee.token] : []
    },
    taskRun: {
      config: config.agent,
      modelKeySecret: config.modelKeySecret,
      secrets: [config.modelKeySecret],
      gitee: {
        client: giteeClient,
        token: config.gitee.token || void 0,
        secrets: config.gitee.token ? [config.gitee.token] : []
      }
    }
  });
  const controller = new AbortController();
  let shuttingDown = false;
  const shutdown = (signalName) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Worker \u6536\u5230 ${signalName}\uFF0C\u7B49\u5F85\u5F53\u524D\u4EFB\u52A1\u5B8C\u6210\u540E\u9000\u51FA...`);
    controller.abort();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  try {
    await runWorkerLoop({
      pool,
      config,
      handlers,
      signal: controller.signal,
      processOptions: { secrets }
    });
  } finally {
    await pool.end();
  }
}
main().catch((error) => {
  console.error("Worker \u8FD0\u884C\u5931\u8D25\uFF1A", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
