const gulp = require("gulp");
const babel = require("gulp-babel");
const terser = require("gulp-terser");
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
    .pipe(
      terser({
        compress: {
          drop_console: false, // 是否移除 console
          pure_funcs: ["console.log"], // 移除特定的函数调用
        },
        format: {
          comments: false, // 移除所有注释
          beautify: false, // 不美化输出
          indent_level: 0, // 缩进级别为0
          semicolons: true, // 使用分号
        },
        mangle: {
          toplevel: true, // 混淆变量名
        },
      })
    )
    .pipe(gulp.dest("cjs/"));
}

exports.default = gulp.series(clean, buildCJS);
