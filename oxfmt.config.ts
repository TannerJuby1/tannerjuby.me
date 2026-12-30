import config from '@fisch0920/config/oxfmt'

export default {
  ...config,
  ignorePatterns: [
    'pnpm-workspace.yaml',
    '**/next-env.d.ts',
    // basic-sdlc files are installed and checksum-tracked; its plan documents
    // are written in its own template format. Neither is reformatted.
    '.sdlc/**',
    '.opencode/**',
    'docs/plans/**'
  ]
}
