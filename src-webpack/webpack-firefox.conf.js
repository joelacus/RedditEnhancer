const mode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
const path = require('path');
const HtmlMinimizerPlugin = require('html-minimizer-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
var webpack = require('webpack');
const wallBypass = process.env.INCLUDE_WALL_BYPASS === '1';
const stripWallBypassLocales = require('./build/strip_wall_bypass_locales');
const addWallBypassManifest = require('./build/add_wall_bypass_manifest');

module.exports = {
	mode: mode,
	devtool: mode === 'development' ? 'source-map' : false,
	entry: {
		background: './src/common/background.js',
		content: './src/common/content_index.js',
		content_first: './src/common/content_first_index.js',
		'popup/popup': './src/common/popup/popup_index.js',
		restore_config: './src/common/restore_config.js',
		user_tagging_manager: './src/common/user_tagging_manager.js',
		block_manager: './src/common/block_manager.js',
		blocked_subreddit: './src/common/blocked_subreddit.js',
		system_theme_detector: './src/common/content/system_theme_detector.js',
	},
	output: {
		path: path.resolve(__dirname, 'dist/firefox'),
		filename: '[name].js',
		clean: true,
	},
	module: {
		rules: [
			{
				test: /\.hbs$/i,
				loader: 'handlebars-loader',
				options: {
					partialDirs: [path.resolve(__dirname, 'src/common/templates/partials')],
				},
			},
			{
				test: /\.css$/i,
				use: [MiniCssExtractPlugin.loader, 'css-loader'],
			},
			{
				test: /\.(?:png)$/i,
				type: 'asset/resource',
				generator: {
					filename: './icons/[hash][ext][query]',
				},
			},
			{
				test: /\.(?:svg)$/i,
				type: 'asset/resource',
				generator: {
					filename: './icons/ui/[name][ext][query]',
				},
			},
			...(wallBypass
				? []
				: [
						{
							test: /_locales[/\\][^/\\]+[/\\]messages\.json$/,
							loader: path.resolve(__dirname, 'build/strip_wall_bypass_locales.js'),
						},
					]),
		],
	},
	plugins: [
		new MiniCssExtractPlugin(),
		new CopyPlugin({
			patterns: [
				{
					context: path.resolve(__dirname, 'src/common/_locales'),
					from: '**/*.json',
					to: '_locales',
					transform: wallBypass ? undefined : stripWallBypassLocales,
				},
				{
					context: path.resolve(__dirname, 'src/common/rules'),
					from: '*.json',
					to: 'rules',
					filter: wallBypass ? undefined : (resourcePath) => !resourcePath.endsWith('rv1_ua_ruleset.json'),
				},
				{
					context: path.resolve(__dirname, 'src/common/icons'),
					from: 'icon-*.png',
					to: 'icons',
				},
				{
					context: path.resolve(__dirname, 'src/manifest_firefox'),
					from: 'manifest.json',
					to: 'manifest.json',
					transform: wallBypass ? addWallBypassManifest : undefined,
				},
				{
					context: path.resolve(__dirname, 'src/common'),
					from: 'restore_config.html',
					to: 'restore_config.html',
				},
				{
					context: path.resolve(__dirname, 'src/common'),
					from: 'user_tagging_manager.html',
					to: 'user_tagging_manager.html',
				},
				{
					context: path.resolve(__dirname, 'src/common'),
					from: 'block_manager.html',
					to: 'block_manager.html',
				},
				{
					context: path.resolve(__dirname, 'src/common'),
					from: 'blocked_subreddit.html',
					to: 'blocked_subreddit.html',
				},
				{
					context: path.resolve(__dirname, 'src/common'),
					from: 'options_page/options.css',
					to: 'options.css',
				},
				{
					context: path.resolve(__dirname, '.'),
					from: 'changelog.txt',
					to: 'changelog.txt',
				},
				{
					context: path.resolve(__dirname, 'src/common'),
					from: 'content_first/RE_styles.css',
					to: 'RE_styles.css',
				},
				{
					context: path.resolve(__dirname, 'src/common'),
					from: 'content_first/RE_UI_styles.css',
					to: 'RE_UI_styles.css',
				},
			],
		}),
		new HtmlWebpackPlugin({
			filename: 'popup/popup.html',
			template: './src/common/popup/popup.hbs',
			chunks: ['popup/popup'],
			minify: false,
		}),
		new HtmlWebpackPlugin({
			filename: 'options.html',
			template: './src/common/options_page/options.hbs',
			chunks: [],
			minify: false,
		}),
		new webpack.DefinePlugin({
			BROWSER_API: 'browser',
			CHECK_LEGACY_FIREFOX: true,
			IS_CHROME: false,
			IS_DEV_BUILD: mode === 'development' ? true : false,
			INCLUDE_WALL_BYPASS: JSON.stringify(wallBypass),
		}),
	],
	optimization: {
		minimize: mode === 'production' ? true : false,
		minimizer: [
			new HtmlMinimizerPlugin(),
			new CssMinimizerPlugin(),
			new TerserPlugin({
				parallel: true,
			}),
		],
		usedExports: true,
	},
	performance: {
		hints: false,
	},
};
