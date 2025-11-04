const gulp = require("gulp");
const babel = require("gulp-babel");
const del = require("del");
const { optimize } = require("svgo");
const through = require("through2");

function clean() {
  return del("./cjs/**");
}

function optimizeSvgPathsWithSvgo() {
  return through.obj(function (file, encoding, callback) {
    if (file.isBuffer()) {
      let content = file.contents.toString("utf8");
      const pathRegex = /\bd: "([^"]*)"/;
      const match = content.match(pathRegex);
      if (match && match[1]) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${match[1]}"/></svg>`;
        const optimizeResult = optimize(svg, {
          plugins: [
            {
              name: "convertPathData",
              active: true,
              params: { floatPrecision: 2 },
            },
          ],
        });
        const result = optimizeResult.data.match(/d="([^"]*)"/);
        if (result && result[1]) {
          content = content.replace(pathRegex, `d:"${result[1]}"`);
        }
      }

      file.contents = Buffer.from(content);
    }
    this.push(file);
    callback();
  });
}

function buildCJS() {
  return gulp
    .src(["es/**/*.js"])
    .pipe(
      babel({
        plugins: ["@babel/plugin-transform-modules-commonjs"],
      })
    )
    .pipe(optimizeSvgPathsWithSvgo())
    .pipe(gulp.dest("cjs/"));
}

exports.default = gulp.series(clean, buildCJS);
