const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");

module.exports = (env, argv) => {
  const isProduction = argv.mode === "production";

  return {
    entry: {
      bundle: "./src/index.js",
      home: "./src/home.js",
    },
    output: {
      filename: "[name].js",
      path: path.resolve(__dirname, "dist"),
      clean: true,
    },
    module: {
      rules: [
        {
          test: /fotorama\.js$/,
          include: path.resolve(__dirname, "node_modules", "fotorama"),
          use: path.resolve(__dirname, "fotorama-loader.cjs"),
        },
        {
          test: /fotorama(?:@2x)?\.png$/,
          type: "asset/resource",
        },
        {
          test: /\.css$/i,
          use: [
            isProduction ? MiniCssExtractPlugin.loader : "style-loader",
            "css-loader",
          ],
        },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: isProduction ? "./src/index.html" : "./src/preview/index.html",
        chunks: ["bundle"],
      }),
      new HtmlWebpackPlugin({
        filename: "home.html",
        template: isProduction ? "./src/home.html" : "./src/preview/home.html",
        chunks: ["home"],
      }),
      ...(isProduction
        ? [
            new MiniCssExtractPlugin({
              filename: "styles.css",
            }),
          ]
        : []),
    ],
    optimization: {
      splitChunks: isProduction
        ? {
            cacheGroups: {
              styles: {
                name: "styles",
                type: "css/mini-extract",
                chunks: "all",
                enforce: true,
              },
            },
          }
        : false,
    },
    devServer: {
      static: {
        directory: path.resolve(__dirname, "src", "preview"),
        publicPath: "/preview-assets",
      },
      compress: true,
      host: "localhost",
      port: 8000,
      open: true,
      hot: true,
    },
    mode: isProduction ? "production" : "development",
  };
};
