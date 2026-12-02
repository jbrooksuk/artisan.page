import manifest from '../manifest.json' with { type: 'json' }

const { laravel } = manifest

function hasDefault(value) {
  return value !== null && value !== undefined && value !== false && value !== ''
    && !(Array.isArray(value) && value.length === 0)
}

function formatDefault(value) {
  return `; default: \`${typeof value === 'string' ? value : JSON.stringify(value)}\``
}

export function renderHome() {
  const lines = []
  lines.push('# Artisan.page')
  lines.push('')
  lines.push('> The Laravel Artisan cheatsheet — browse every `php artisan` command from Laravel 5.x through 13.x.')
  lines.push('')
  lines.push(`The latest supported version is **Laravel ${laravel[0]}**.`)
  lines.push('')
  lines.push('## Versions')
  lines.push('')
  for (const v of laravel) {
    lines.push(`- [Laravel ${v}](https://artisan.page/${v})`)
  }
  lines.push('')
  lines.push('## Resources')
  lines.push('')
  lines.push('- Documentation for agents: https://artisan.page/llms.txt')
  lines.push('- API catalog: https://artisan.page/.well-known/api-catalog')
  lines.push('- Source: https://github.com/jbrooksuk/artisan.page')
  return lines.join('\n')
}

export function renderVersionIndex(version, commands, isMarkdownPath) {
  const lines = []
  lines.push(`# Laravel ${version} Artisan commands`)
  lines.push('')
  lines.push(`> The complete list of \`php artisan\` commands available in Laravel ${version}.`)
  lines.push('')
  lines.push(`${commands.length} commands are documented.`)
  lines.push('')
  lines.push('## Commands')
  lines.push('')
  for (const cmd of commands) {
    const slug = cmd.name.replace(':', '')
    const desc = cmd.description ? ` — ${cmd.description}` : ''
    const markdownExtension = isMarkdownPath ? '.md' : ''
    lines.push(`- [\`php artisan ${cmd.name}\`](https://artisan.page/${version}/${slug}${markdownExtension})${desc}`)
  }
  lines.push('')
  lines.push(`Source: https://artisan.page/${version}${isMarkdownPath ? '.md' : ''}`)
  return lines.join('\n')
}

export function renderCommand(command, version, isMarkdownPath) {
  const lines = []
  lines.push(`# \`php artisan ${command.name}\``)
  lines.push('')
  if (command.description) {
    lines.push(`> ${command.description}`)
    lines.push('')
  }
  lines.push(`**Laravel version:** ${version}`)
  lines.push('')
  lines.push('## Synopsis')
  lines.push('')
  lines.push('```bash')
  lines.push(`php artisan ${command.synopsis}`)
  lines.push('```')

  if (command.arguments && command.arguments.length) {
    lines.push('')
    lines.push('## Arguments')
    lines.push('')
    for (const arg of command.arguments) {
      const required = arg.required ? ' *(required)*' : ''
      const defaultValue = hasDefault(arg.default) ? formatDefault(arg.default) : ''
      const description = arg.description ? ` — ${arg.description}` : ''
      lines.push(`- \`${arg.name}\`${required}${description}${defaultValue}`)
    }
  }

  if (command.options && command.options.length) {
    lines.push('')
    lines.push('## Options')
    lines.push('')
    const sorted = [...command.options].sort((a, b) => a.name.localeCompare(b.name))
    for (const opt of sorted) {
      const value = opt.value_required ? ' *(value required)*' : opt.value_optional ? ' *(value optional)*' : ''
      const defaultValue = hasDefault(opt.default) ? formatDefault(opt.default) : ''
      const description = opt.description ? ` — ${opt.description}` : ''
      lines.push(`- \`--${opt.name}\`${value}${description}${defaultValue}`)
    }
  }

  if (command.aliases && command.aliases.length) {
    lines.push('')
    lines.push('## Aliases')
    lines.push('')
    for (const alias of command.aliases) {
      lines.push(`- \`${alias}\``)
    }
  }

  const slug = command.name.replace(':', '')
  lines.push('')
  lines.push(`Source: https://artisan.page/${version}/${slug}${isMarkdownPath ? '.md' : ''}`)
  return lines.join('\n')
}
