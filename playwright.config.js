module.exports = {
  testDir: './tests',
  use: process.env.CI ? {channel: 'chrome'} : {}
}
