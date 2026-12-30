module.exports = {
  apps: [
    {
      name: 'webapp',
      script: 'node',
      args: 'tools/serve.mjs --port 3000 --host 0.0.0.0',
      cwd: '/home/user/webapp',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      watch: false,
      instances: 1,
      exec_mode: 'fork'
    }
  ]
}
