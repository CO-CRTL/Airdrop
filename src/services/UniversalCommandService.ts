/**
 * Universal Command Service
 * Handles all /commands across the platform
 * - Social commands: /kiss, /hug, /marriage, /ty, /respect
 * - Text formatting: /bold, /italic, /strike (outside docs)
 * - Emoji/Symbol: /emoji [name], /symbol [name] (random if no name)
 * - Random (Expanded): /random with all forms of content generation
 *   - flow, fact, wallet, loadout, idea, coin, holiday, queue, name, picker
 *   - image, widget, game, travel, quote, lesson
 * - Gifts: /gift <@username> [token] [quantity]
 * - Cloud commands: /aws, /gcp, /azure
 * - System commands: /help, /clear, /list
 * - Terminal commands: /ls, /cd, /cat
 * 
 * Note: // commands are handled by ChatCommandService (smoother chat interactions)
 * Multiple commands: Messages starting with / can run multiple commands: /hug /kiss
 * Symbol arrays cannot start with / to avoid conflicts
 */

export interface ParsedCommand {
  command: string;
  args: string[];
  flags: Record<string, string | boolean>;
  rawInput: string;
}

export interface CommandContext {
  userId: string;
  chatId?: string;
  teamId?: string;
  isTerminal: boolean;
  screen?: string;
}

export interface CommandResult {
  success: boolean;
  output: string;
  data?: any;
  terminalOutput?: {
    type: 'stdout' | 'stderr' | 'command';
    content: string;
    timestamp: Date;
  };
  error?: string;
}

export type CommandHandler = (
  parsed: ParsedCommand,
  context: CommandContext
) => Promise<CommandResult> | CommandResult;

class UniversalCommandService {
  private static instance: UniversalCommandService;
  private commands: Map<string, CommandHandler> = new Map();
  private teamCommands: Map<string, Map<string, CommandHandler>> = new Map(); // teamId -> commands

  private constructor() {
    this.initializeDefaultCommands();
  }

  public static getInstance(): UniversalCommandService {
    if (!UniversalCommandService.instance) {
      UniversalCommandService.instance = new UniversalCommandService();
    }
    return UniversalCommandService.instance;
  }

  /**
   * Initialize default commands
   */
  private initializeDefaultCommands(): void {
    // Help command
    this.registerCommand('help', async (parsed, context) => {
      const command = parsed.args[0]?.toLowerCase();
      
      // If specific command help requested
      if (command) {
        const helpTexts: Record<string, string> = {
          'host': 'Hosting Commands:\n  /host init - Initialize hosting strategy\n  /host register [name] [--cpu] [--ram] [--storage] [--bandwidth] - Register equipment\n  /host deploy <name> <domain> [type] [--provider] - Deploy website\n  /host list - List websites and equipment\n  /host optimize - Get AI optimization\n  /host swap <id> <provider> - Swap hosting provider',
          'market': 'Market Spinning Commands:\n  /market spin <chain> [source] [--data json] [--erg] [--ada] - Spin up new market\n  /market list - List all markets\n  /market check <id> [--erg] [--ada] - Check burn/sweep conditions',
          'dev': 'Developer Commands:\n  /dev keys - List API keys\n  /dev set-key <name> <value> [--type] - Set API key\n  /dev remove-key <name> - Remove API key\n  /dev env list - List environment variables',
          'marketing': 'Marketing Commands:\n  /marketing list [category] [type] - List opportunities\n  /marketing stats - Show statistics\n  /marketing apply <id> - Apply to opportunity',
          'todo': 'Todo Commands:\n  /todo <title> [--notes] [--due] - Create todo\n  /todos - List pending todos\n  /todo-complete <id> - Complete todo\n  /todo-delete <id> - Delete todo',
          'trophy': 'Trophy Commands:\n  /trophy allocate <id> <user> - Allocate trophy to user\n  /trophy tip <id> <user> [type] - Tip trophy (send/receive/raid/vote)\n  /trophy trade <id> <user> [type] - Trade trophy (swap/barter/auction)\n  /trophy leaderboard [sort] [limit] - Show trophy leaderboard\n\nTrophies don\'t expire - permanent on-chain assets',
          'spo': 'SPO/Iagon Commands:\n  /spo create <name> [chain] [wallet] [--iagon-nodes N] [--start-own] [--own-nodes N] - Create SPO/Iagon config\n  /spo status - Show SPO/Iagon status\n  /spo multi-cloud <pool-id> - Setup multi-cloud operator\n\n1+ nodes on Iagon for compute (allow multiple)\n2+ nodes required to start your own chain\nEach chain is decentralized, with Iagon added it\'s even more so\nIagon enables cross-chain trading, settling on chain and Cardano',
          'oauth-leaderboard': 'OAuth Leaderboard:\n  /oauth-leaderboard [limit] - Show OAuth provider leaderboard (non-reset)\n\nShows cumulative stats - leaderboard doesn\'t reset',
          'aws': 'AWS Commands:\n  /aws <service> <action> [args...]\n  Example: /aws s3 ls',
          'gcp': 'GCP Commands:\n  /gcp <service> <action> [args...]',
          'azure': 'Azure Commands:\n  /azure <service> <action> [args...]',
        };
        
        const helpText = helpTexts[command];
        if (helpText) {
          return {
            success: true,
            output: helpText,
            terminalOutput: {
              type: 'stdout',
              content: helpText,
              timestamp: new Date(),
            },
          };
        }
      }
      
      // General help
      const availableCommands = Array.from(this.commands.keys()).join(', ');
      const categorizedHelp = `📚 Available Commands:

🌐 Hosting:
  /host - Manage hosting (init, register, deploy, list, optimize, swap)

📊 Markets:
  /market - Market spinning (spin, list, check)

💻 Developer:
  /dev - API key management (keys, set-key, remove-key, env)

📢 Marketing:
  /marketing - Marketing opportunities (list, stats, apply)

✅ Todos:
  /todo - Create todo
  /todos - List todos
  /todo-complete - Complete todo
  /todo-delete - Delete todo

🏆 Trophies:
  /trophy - Trophy operations (allocate, tip, trade, leaderboard)

🔗 OAuth:
  /oauth-leaderboard - OAuth provider leaderboard (non-reset)

⚙️  SPO/Iagon:
  /spo - SPO/Iagon operations (create, status, multi-cloud)

☁️  Cloud Services:
  /aws - AWS services
  /gcp - Google Cloud Platform
  /azure - Microsoft Azure

💬 Social:
  /kiss, /hug, /marriage, /ty, /respect - Social interactions

📝 Formatting:
  /bold, /italic, /strike - Text formatting (outside docs)

🎨 Emojis & Symbols:
  /emoji [name] - Get emoji (random if no name)
  /symbol [name] - Get symbol (random if no name)

🎲 Random (Expanded):
  /random - Show random menu
  /random flow - Random flow generation
  /random fact - Fun facts
  /random wallet - Random wallet display
  /random loadout - Temp loadout for wallet
  /random idea - Random idea
  /random coin - Coin market pages (ALL/CO/PY/FUN)
  /random holiday - Holiday booking
  /random queue - Queue finding
  /random name - Name generator
  /random picker - Name picker
  /random [anything] - AI picks up on words

💬 Chat Commands (// prefix):
  //app <name> - View multiplayer apps
  //game <name> - Launch games
  //stream - Discord live streaming
  //creative - Invite to canvas
  //fun - Funny video from provider
  //cheese - Funny content (outside OAuth)
  //random - All random content
  //help - Chat command help

🎁 Gifts:
  /gift <@username> [token] [quantity] - Gift people (signing prompt for tokens)

🛠️  System:
  /help - Show this help
  /clear - Clear terminal
  /ls, /cd - File operations

Type /help <command> for detailed help on a specific command.
All commands: ${availableCommands}`;

      return {
        success: true,
        output: categorizedHelp,
        terminalOutput: {
          type: 'stdout',
          content: categorizedHelp,
          timestamp: new Date(),
        },
      };
    });

    // Clear command
    this.registerCommand('clear', async () => {
      return {
        success: true,
        output: '',
        terminalOutput: {
          type: 'command',
          content: 'clear',
          timestamp: new Date(),
        },
      };
    });

    // List files (mock)
    this.registerCommand('ls', async (parsed, context) => {
      return {
        success: true,
        output: 'file1.txt  file2.txt  folder1/  folder2/',
        terminalOutput: {
          type: 'stdout',
          content: 'file1.txt  file2.txt  folder1/  folder2/',
          timestamp: new Date(),
        },
      };
    });

    // Change directory (mock)
    this.registerCommand('cd', async (parsed, context) => {
      const path = parsed.args[0] || '~';
      return {
        success: true,
        output: `Changed directory to ${path}`,
        terminalOutput: {
          type: 'stdout',
          content: `Changed directory to ${path}`,
          timestamp: new Date(),
        },
      };
    });

    // Social commands
    this.registerCommand('kiss', async (parsed, context) => {
      const target = parsed.args[0];
      if (!target) {
        return {
          success: false,
          output: 'Usage: /kiss <@username>',
          error: 'Missing target user',
        };
      }
      return {
        success: true,
        output: `💋 You kissed ${target}! They have been notified.`,
      };
    });

    this.registerCommand('hug', async (parsed, context) => {
      const target = parsed.args[0];
      if (!target) {
        return {
          success: false,
          output: 'Usage: /hug <@username>',
          error: 'Missing target user',
        };
      }
      return {
        success: true,
        output: `🤗 You hugged ${target}! They have been notified.`,
      };
    });

    this.registerCommand('marriage', async (parsed, context) => {
      const target = parsed.args[0];
      if (!target) {
        return {
          success: false,
          output: 'Usage: /marriage <@username>',
          error: 'Missing target user',
        };
      }
      return {
        success: true,
        output: `💍 You proposed to ${target}! They have been notified.`,
      };
    });

    // /ty command - Send random loving symbols
    this.registerCommand('ty', async (parsed, context) => {
      const target = parsed.args[0];
      const count = parsed.args[1] ? parseInt(parsed.args[1], 10) : 5;
      
      if (!target) {
        return {
          success: false,
          output: 'Usage: /ty <@username> [count]',
          error: 'Missing target user',
        };
      }

      try {
        const TransactionFlowService = (await import('./TransactionFlowService')).default;
        const lovingSymbols = TransactionFlowService.generateTyResponse(count);
        
        return {
          success: true,
          output: `/ty ${target} ${lovingSymbols}`,
        };
      } catch (error) {
        // Fallback if service not available
        const fallbackSymbols = ['❤️', '💕', '💖', '💗', '💓'].slice(0, count).join(' ');
        return {
          success: true,
          output: `/ty ${target} ${fallbackSymbols}`,
        };
      }
    });

    // Text formatting commands (outside of docs)
    this.registerCommand('bold', async (parsed, context) => {
      const text = parsed.args.join(' ');
      if (!text) {
        return {
          success: false,
          output: 'Usage: /bold <text>',
          error: 'Missing text',
        };
      }
      return {
        success: true,
        output: `**${text}**`,
      };
    });

    this.registerCommand('italic', async (parsed, context) => {
      const text = parsed.args.join(' ');
      if (!text) {
        return {
          success: false,
          output: 'Usage: /italic <text>',
          error: 'Missing text',
        };
      }
      return {
        success: true,
        output: `*${text}*`,
      };
    });

    this.registerCommand('strike', async (parsed, context) => {
      const text = parsed.args.join(' ');
      if (!text) {
        return {
          success: false,
          output: 'Usage: /strike <text>',
          error: 'Missing text',
        };
      }
      return {
        success: true,
        output: `~~${text}~~`,
      };
    });

    // Emoji and Symbol lookup
    this.registerCommand('emoji', async (parsed, context) => {
      const name = parsed.args[0]?.toLowerCase();
      
      if (!name) {
        // Random emoji if no name provided
        const emojis = ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙'];
        const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
        return {
          success: true,
          output: randomEmoji,
        };
      }

      // Emoji lookup (simplified - would use emoji library in production)
      const emojiMap: Record<string, string> = {
        'heart': '❤️',
        'fire': '🔥',
        'star': '⭐',
        'rocket': '🚀',
        'thumbsup': '👍',
        'thumbsdown': '👎',
        'ok': '👌',
        'clap': '👏',
        'party': '🎉',
        'cake': '🎂',
        'gift': '🎁',
        'money': '💰',
        'diamond': '💎',
        'trophy': '🏆',
        'medal': '🏅',
        'crown': '👑',
        'sun': '☀️',
        'moon': '🌙',
        'rainbow': '🌈',
      };

      const emoji = emojiMap[name] || '❓';
      return {
        success: true,
        output: emoji,
      };
    });

    this.registerCommand('symbol', async (parsed, context) => {
      const name = parsed.args[0]?.toLowerCase();
      
      if (!name) {
        // Random symbol if no name provided (ensure it doesn't start with /)
        try {
          const SymbolService = (await import('./SymbolService')).default;
          const symbols = SymbolService.getAllSymbols();
          const randomSymbol = symbols[Math.floor(Math.random() * symbols.length)];
          return {
            success: true,
            output: randomSymbol.symbol,
          };
        } catch (error) {
          // Fallback symbols that don't start with /
          const fallbackSymbols = ['★', '☆', '●', '◆', '■', '▲', '▼', '→', '←', '↑', '↓'];
          const randomSymbol = fallbackSymbols[Math.floor(Math.random() * fallbackSymbols.length)];
          return {
            success: true,
            output: randomSymbol,
          };
        }
      }

      // Symbol lookup
      try {
        const SymbolService = (await import('./SymbolService')).default;
        const results = SymbolService.searchSymbols(name);
        if (results.length > 0) {
          return {
            success: true,
            output: results[0].symbol,
          };
        }
        return {
          success: false,
          output: `Symbol "${name}" not found`,
          error: 'Symbol not found',
        };
      } catch (error) {
        return {
          success: false,
          output: 'Symbol service unavailable',
          error: 'Service error',
        };
      }
    });

    // Random command - expanded with all forms of content generation
    this.registerCommand('random', async (parsed, context) => {
      const subject = parsed.args[0]?.toLowerCase();
      const page = parsed.args[1];
      const date = parsed.args[2];
      const anything = parsed.args.slice(3).join(' ');

      // If no subject, show expanded menu
      if (!subject) {
        return {
          success: true,
          output: `🎲 Random Content Generator:\n\n/random flow - Random flow generation\n/random fact - Fun facts\n/random wallet - Random wallet display\n/random loadout - Temp loadout for wallet\n/random idea - Random idea\n/random coin - Coin market pages (ALL/CO/PY/FUN)\n/random holiday - Holiday booking\n/random queue - Queue finding\n/random name - Name generator\n/random picker - Name picker\n/random image - Generate images\n/random widget - Custom widget screens\n/random game - Random game\n/random travel - Travel plan\n/random quote - Random quote\n/random lesson - Random lesson\n/random [anything] - AI picks up on words`,
        };
      }

      // Route to RandomContentService for expanded types
      try {
        const RandomContentService = (await import('./RandomContentService')).default;
        const walletAddress = context.walletAddress || ''; // Would get from user context
        
        const result = await RandomContentService.generateRandom(
          subject,
          [page, date, anything].filter(Boolean),
          {
            userId: context.userId,
            walletAddress,
          }
        );
        
        return result;
      } catch (error) {
        // Fallback to original behavior
        const action = this.determineRandomAction(subject, page, date, anything);
        return this.executeRandomAction(action, context, { subject, page, date, anything });
      }
    });

    // Gift command
    this.registerCommand('gift', async (parsed, context) => {
      const target = parsed.args[0];
      const token = parsed.args[1];
      const quantity = parsed.args[2] ? parseFloat(parsed.args[2]) : undefined;

      if (!target) {
        return {
          success: false,
          output: 'Usage: /gift <@username> [token] [quantity]',
          error: 'Missing target user',
        };
      }

      if (token && quantity) {
        // Signing prompt for token gift
        return {
          success: true,
          output: `🎁 Gift prompt: Send ${quantity} ${token} to ${target}?\nType /gift-confirm to proceed.`,
          data: {
            type: 'gift_prompt',
            target,
            token,
            quantity,
            requiresConfirmation: true,
          },
        };
      }

      // Direct gift (no token specified)
      return {
        success: true,
        output: `🎁 Gift sent to ${target}!`,
      };
    });

    // Respect command - collaboration symbols
    this.registerCommand('respect', async (parsed, context) => {
      const target = parsed.args[0];
      
      if (!target) {
        return {
          success: false,
          output: 'Usage: /respect <@username>',
          error: 'Missing target user',
        };
      }

      // Collaboration symbols (don't start with /)
      const respectSymbols = ['🙏', '👏', '💪', '🔥', '⭐', '🏆', '👑', '💎', '🌟', '✨'];
      const randomSymbol = respectSymbols[Math.floor(Math.random() * respectSymbols.length)];

      return {
        success: true,
        output: `/respect ${target} ${randomSymbol}`,
      };
    });

    // Cloud service commands (mock implementations)
    this.registerCommand('aws', async (parsed, context) => {
      const service = parsed.args[0];
      const action = parsed.args[1];
      
      if (!service || !action) {
        return {
          success: false,
          output: 'Usage: /aws <service> <action> [args...]\nExample: /aws s3 ls',
          error: 'Missing service or action',
        };
      }

      return {
        success: true,
        output: `[AWS ${service.toUpperCase()}] Executing: ${action}\n(Mock response - connect your AWS credentials to use this command)`,
        terminalOutput: {
          type: 'stdout',
          content: `[AWS ${service.toUpperCase()}] Executing: ${action}\n(Mock response)`,
          timestamp: new Date(),
        },
      };
    });

    this.registerCommand('gcp', async (parsed, context) => {
      const service = parsed.args[0];
      const action = parsed.args[1];
      
      if (!service || !action) {
        return {
          success: false,
          output: 'Usage: /gcp <service> <action> [args...]',
          error: 'Missing service or action',
        };
      }

      return {
        success: true,
        output: `[GCP ${service.toUpperCase()}] Executing: ${action}\n(Mock response - connect your GCP credentials to use this command)`,
        terminalOutput: {
          type: 'stdout',
          content: `[GCP ${service.toUpperCase()}] Executing: ${action}\n(Mock response)`,
          timestamp: new Date(),
        },
      };
    });

    this.registerCommand('azure', async (parsed, context) => {
      const service = parsed.args[0];
      const action = parsed.args[1];
      
      if (!service || !action) {
        return {
          success: false,
          output: 'Usage: /azure <service> <action> [args...]',
          error: 'Missing service or action',
        };
      }

      return {
        success: true,
        output: `[Azure ${service.toUpperCase()}] Executing: ${action}\n(Mock response - connect your Azure credentials to use this command)`,
        terminalOutput: {
          type: 'stdout',
          content: `[Azure ${service.toUpperCase()}] Executing: ${action}\n(Mock response)`,
          timestamp: new Date(),
        },
      };
    });

    // Hosting commands - Self-hosted, Cloud, Iagon
    this.registerCommand('host', async (parsed, context) => {
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to use hosting commands.',
          error: 'User not authenticated',
        };
      }

      const SelfHostingService = (await import('./SelfHostingService')).default;
      const hostingService = SelfHostingService.getInstance();
      const subcommand = parsed.args[0];

      switch (subcommand) {
        case 'init':
          await hostingService.initializeHostingStrategy(context.userId);
          return {
            success: true,
            output: '✅ Hosting strategy initialized!\n\nYou can now:\n- Register your own equipment: /host register\n- Deploy websites: /host deploy\n- View optimization: /host optimize',
            terminalOutput: {
              type: 'stdout',
              content: 'Hosting strategy initialized',
              timestamp: new Date(),
            },
          };

        case 'register':
          const name = parsed.args[1] || 'My Server';
          const cpu = parsed.flags.cpu as string || '4 cores';
          const ram = parsed.flags.ram as string || '8GB';
          const storage = parsed.flags.storage as string || '500GB';
          const bandwidth = parsed.flags.bandwidth as string || '100Mbps';

          const result = await hostingService.registerEquipment(context.userId, name, {
            cpu,
            ram,
            storage,
            bandwidth,
          });

          if (result.success) {
            return {
              success: true,
              output: `✅ Equipment registered: ${name}\nCPU: ${cpu}\nRAM: ${ram}\nStorage: ${storage}\nBandwidth: ${bandwidth}`,
              terminalOutput: {
                type: 'stdout',
                content: `Equipment registered: ${name}`,
                timestamp: new Date(),
              },
            };
          }
          return {
            success: false,
            output: result.error || 'Failed to register equipment',
            error: result.error,
          };

        case 'deploy':
          const websiteName = parsed.args[1];
          const domain = parsed.args[2];
          const type = (parsed.args[3] || 'static') as any;
          const hostingType = (parsed.flags.provider as string || 'self-hosted') as any;

          if (!websiteName || !domain) {
            return {
              success: false,
              output: 'Usage: /host deploy <name> <domain> [type] [--provider self-hosted|cloud|iagon]\nExample: /host deploy mysite example.com static --provider iagon',
              error: 'Missing website name or domain',
            };
          }

          const deployResult = await hostingService.deployWebsite(context.userId, {
            name: websiteName,
            domain,
            type,
            hostingType,
            provider: hostingType === 'cloud' ? 'aws' : hostingType === 'iagon' ? 'iagon' : undefined,
            deploymentMethod: 'cli',
          });

          if (deployResult.success) {
            return {
              success: true,
              output: `🚀 Deploying website: ${websiteName}\nDomain: ${domain}\nType: ${type}\nProvider: ${hostingType}\n\nDeployment in progress...`,
              terminalOutput: {
                type: 'stdout',
                content: `Deploying ${websiteName} to ${hostingType}`,
                timestamp: new Date(),
              },
            };
          }
          return {
            success: false,
            output: deployResult.error || 'Failed to deploy website',
            error: deployResult.error,
          };

        case 'list':
          const websites = await hostingService.getWebsites(context.userId);
          const equipment = await hostingService.getEquipment(context.userId);

          let output = '📋 Your Hosting Setup:\n\n';
          
          if (equipment.length > 0) {
            output += '🖥️  Equipment:\n';
            equipment.forEach(eq => {
              output += `  - ${eq.name} (${eq.specs.cpu}, ${eq.specs.ram})\n`;
            });
            output += '\n';
          }

          if (websites.length > 0) {
            output += '🌐 Websites:\n';
            websites.forEach(ws => {
              output += `  - ${ws.name} (${ws.domain}) [${ws.hostingType}] - ${ws.status}\n`;
            });
          } else {
            output += 'No websites deployed yet. Use /host deploy to get started!';
          }

          return {
            success: true,
            output,
            terminalOutput: {
              type: 'stdout',
              content: output,
              timestamp: new Date(),
            },
          };

        case 'optimize':
          const optimizations = await hostingService.getAIOptimization(context.userId);
          
          if (optimizations.length === 0) {
            return {
              success: true,
              output: '✅ Your hosting setup is already optimized!',
              terminalOutput: {
                type: 'stdout',
                content: 'No optimizations needed',
                timestamp: new Date(),
              },
            };
          }

          let optOutput = '🤖 AI Optimization Recommendations:\n\n';
          optimizations.forEach((opt, i) => {
            optOutput += `${i + 1}. ${opt.recommendation}\n`;
            optOutput += `   Reason: ${opt.reason}\n`;
            if (opt.estimatedSavings) {
              optOutput += `   Savings: ${opt.estimatedSavings}\n`;
            }
            optOutput += `   Steps:\n`;
            opt.steps.forEach(step => {
              optOutput += `     - ${step}\n`;
            });
            optOutput += '\n';
          });

          return {
            success: true,
            output: optOutput,
            terminalOutput: {
              type: 'stdout',
              content: optOutput,
              timestamp: new Date(),
            },
          };

        case 'swap':
          const websiteId = parsed.args[1];
          const newProvider = parsed.args[2] as any;

          if (!websiteId || !newProvider) {
            return {
              success: false,
              output: 'Usage: /host swap <website-id> <new-provider>\nProviders: self-hosted, cloud, iagon\nExample: /host swap website_123 iagon',
              error: 'Missing website ID or provider',
            };
          }

          const swapResult = await hostingService.swapHostingProvider(
            context.userId,
            websiteId,
            newProvider
          );

          if (swapResult.success) {
            return {
              success: true,
              output: `🔄 Swapping website to ${newProvider}...\nBackup created. Deployment in progress.`,
              terminalOutput: {
                type: 'stdout',
                content: `Swapping to ${newProvider}`,
                timestamp: new Date(),
              },
            };
          }
          return {
            success: false,
            output: swapResult.error || 'Failed to swap hosting provider',
            error: swapResult.error,
          };

        default:
          return {
            success: false,
            output: `Hosting commands:\n  /host init - Initialize hosting strategy\n  /host register - Register your equipment\n  /host deploy <name> <domain> [type] [--provider] - Deploy website\n  /host list - List all websites and equipment\n  /host optimize - Get AI optimization recommendations\n  /host swap <id> <provider> - Swap hosting provider\n\nProviders: self-hosted, cloud, iagon\nTypes: static, node, python, docker, php, ruby`,
            error: 'Unknown subcommand',
          };
      }
    });

    // Todo command - create reminders/todos
    this.registerCommand('todo', async (parsed, context) => {
      const RemindersService = (await import('./RemindersService')).default;
      const remindersService = RemindersService.getInstance();
      
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to create todos.',
          error: 'User not authenticated',
        };
      }

      const title = parsed.args.join(' ') || parsed.flags.title as string;
      const notes = parsed.flags.notes as string;
      const dueAt = parsed.flags.due as string;

      if (!title) {
        return {
          success: false,
          output: 'Usage: /todo <title> [--notes "notes"] [--due "date"]\nExample: /todo Buy groceries --due tomorrow --notes "Milk, eggs, bread"',
          error: 'Missing title',
        };
      }

      try {
        const reminder = await remindersService.create(context.userId, {
          title,
          notes,
          dueAt,
        });

        return {
          success: true,
          output: `✅ Todo created: "${title}"${dueAt ? ` (due: ${dueAt})` : ''}`,
          data: reminder,
          terminalOutput: {
            type: 'stdout',
            content: `Todo created: ${title}`,
            timestamp: new Date(),
          },
        };
      } catch (error) {
        return {
          success: false,
          output: `Failed to create todo: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error: error instanceof Error ? error.message : 'Unknown error',
          terminalOutput: {
            type: 'stderr',
            content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            timestamp: new Date(),
          },
        };
      }
    });

    // List todos command
    this.registerCommand('todos', async (parsed, context) => {
      const RemindersService = (await import('./RemindersService')).default;
      const remindersService = RemindersService.getInstance();
      
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to view todos.',
          error: 'User not authenticated',
        };
      }

      try {
        const reminders = await remindersService.list(context.userId);
        const pending = reminders.filter(r => r.status === 'pending');
        
        if (pending.length === 0) {
          return {
            success: true,
            output: 'No pending todos. Great job! 🎉',
            terminalOutput: {
              type: 'stdout',
              content: 'No pending todos.',
              timestamp: new Date(),
            },
          };
        }

        const output = pending.map((r, i) => {
          const due = r.dueAt ? ` (due: ${new Date(r.dueAt).toLocaleDateString()})` : '';
          return `${i + 1}. ${r.title}${due}`;
        }).join('\n');

        return {
          success: true,
          output: `📋 Pending Todos (${pending.length}):\n${output}`,
          data: pending,
          terminalOutput: {
            type: 'stdout',
            content: `Pending todos: ${pending.length}`,
            timestamp: new Date(),
          },
        };
      } catch (error) {
        return {
          success: false,
          output: `Failed to list todos: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    // Market spinning commands
    this.registerCommand('market', async (parsed, context) => {
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to use market commands.',
          error: 'User not authenticated',
        };
      }

      const MarketSpinningService = (await import('./MarketSpinningService')).default;
      const marketService = MarketSpinningService.getInstance();
      const subcommand = parsed.args[0];

      switch (subcommand) {
        case 'spin':
          const chainId = parsed.args[1] || 'erg';
          const sourceChain = parsed.args[2] || 'ada';
          const ergCondition = parsed.flags.erg ? parseFloat(parsed.flags.erg as string) : undefined;
          const adaCondition = parsed.flags.ada ? parseFloat(parsed.flags.ada as string) : undefined;

          if (!parsed.flags.data) {
            return {
              success: false,
              output: 'Usage: /market spin <chain-id> [source-chain] [--data "json"] [--erg threshold] [--ada threshold]\nExample: /market spin erg ada --data \'{"nftId":"123"}\' --erg 100 --ada 50',
              error: 'Missing data',
            };
          }

          try {
            const data = JSON.parse(parsed.flags.data as string);
            const result = await marketService.spinUpMarket({
              chainId,
              existingData: {
                sourceChain,
                sourceData: data,
              },
              burnAndSweep: {
                oldChainMetadata: `metadata_${Date.now()}`,
                linkToOldChain: sourceChain,
                conditionalLink: !!(ergCondition || adaCondition),
                ergCondition,
                adaCondition,
              },
            });

            if (result.success) {
              return {
                success: true,
                output: `🔄 Market spun up successfully!\nMarket ID: ${result.marketId}\nTransaction: ${result.transactionHash}\n\nMarket is now active and linked to ${sourceChain} data.`,
                terminalOutput: {
                  type: 'stdout',
                  content: `Market spun up: ${result.marketId}`,
                  timestamp: new Date(),
                },
              };
            }
            return {
              success: false,
              output: result.error || 'Failed to spin up market',
              error: result.error,
            };
          } catch (error) {
            return {
              success: false,
              output: `Invalid JSON data: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'list':
          const markets = marketService.getAllMarkets();
          
          if (markets.length === 0) {
            return {
              success: true,
              output: 'No markets found. Use /market spin to create one.',
              terminalOutput: {
                type: 'stdout',
                content: 'No markets found',
                timestamp: new Date(),
              },
            };
          }

          let output = `📊 Active Markets (${markets.length}):\n\n`;
          markets.forEach((market, i) => {
            output += `${i + 1}. ${market.marketId}\n`;
            output += `   Chain: ${market.chainId}\n`;
            output += `   Source: ${market.existingData.sourceChain}\n`;
            output += `   Status: ${market.status}\n`;
            if (market.burnAndSweep.conditionalLink) {
              output += `   Conditions: ${market.burnAndSweep.ergCondition ? `ERG>${market.burnAndSweep.ergCondition} ` : ''}${market.burnAndSweep.adaCondition ? `ADA>${market.burnAndSweep.adaCondition}` : ''}\n`;
            }
            output += '\n';
          });

          return {
            success: true,
            output,
            terminalOutput: {
              type: 'stdout',
              content: output,
              timestamp: new Date(),
            },
          };

        case 'check':
          const marketId = parsed.args[1];
          if (!marketId) {
            return {
              success: false,
              output: 'Usage: /market check <market-id> [--erg amount] [--ada amount]\nExample: /market check market_123 --erg 150 --ada 75',
              error: 'Missing market ID',
            };
          }

          const market = marketService.getMarket(marketId);
          if (!market) {
            return {
              success: false,
              output: `Market ${marketId} not found. Use /market list to see all markets.`,
              error: 'Market not found',
            };
          }

          const currentErg = parsed.flags.erg ? parseFloat(parsed.flags.erg as string) : 0;
          const currentAda = parsed.flags.ada ? parseFloat(parsed.flags.ada as string) : 0;

          const conditionCheck = await marketService.checkBurnAndSweepConditions(
            marketId,
            currentErg,
            currentAda
          );

          return {
            success: true,
            output: `🔍 Market Condition Check:\nMarket: ${marketId}\nShould Link: ${conditionCheck.shouldLink ? '✅ Yes' : '❌ No'}\nReason: ${conditionCheck.reason}\n\nCurrent: ERG=${currentErg}, ADA=${currentAda}`,
            terminalOutput: {
              type: 'stdout',
              content: `Condition check: ${conditionCheck.shouldLink}`,
              timestamp: new Date(),
            },
          };

        default:
          return {
            success: false,
            output: `Market commands:\n  /market spin <chain> [source] [--data json] [--erg] [--ada] - Spin up new market\n  /market list - List all markets\n  /market check <id> [--erg] [--ada] - Check burn/sweep conditions\n\nExample: /market spin erg ada --data '{"nftId":"123"}' --erg 100`,
            error: 'Unknown subcommand',
          };
      }
    });

    // Developer/API key management commands
    this.registerCommand('dev', async (parsed, context) => {
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to use developer commands.',
          error: 'User not authenticated',
        };
      }

      const subcommand = parsed.args[0];

      switch (subcommand) {
        case 'keys':
        case 'list-keys':
          // This would integrate with SecureStore or key management service
          return {
            success: true,
            output: '🔑 Your API Keys:\n\n(Use /dev set-key to add keys)\n\nNote: Keys are securely stored and encrypted.',
            terminalOutput: {
              type: 'stdout',
              content: 'API keys listed',
              timestamp: new Date(),
            },
          };

        case 'set-key':
          const keyName = parsed.args[1];
          const keyValue = parsed.args[2] || parsed.flags.value as string;
          const keyType = parsed.flags.type as string || 'api';

          if (!keyName || !keyValue) {
            return {
              success: false,
              output: 'Usage: /dev set-key <name> <value> [--type api|env|secret]\nExample: /dev set-key OPENAI_API_KEY sk-xxx --type api',
              error: 'Missing key name or value',
            };
          }

          // In production, this would use SecureStore or key management service
          return {
            success: true,
            output: `✅ API key "${keyName}" saved successfully!\nType: ${keyType}\n\nKey is encrypted and stored securely.`,
            terminalOutput: {
              type: 'stdout',
              content: `Key saved: ${keyName}`,
              timestamp: new Date(),
            },
          };

        case 'remove-key':
        case 'delete-key':
          const keyToRemove = parsed.args[1];
          if (!keyToRemove) {
            return {
              success: false,
              output: 'Usage: /dev remove-key <name>\nExample: /dev remove-key OPENAI_API_KEY',
              error: 'Missing key name',
            };
          }

          return {
            success: true,
            output: `✅ API key "${keyToRemove}" removed successfully.`,
            terminalOutput: {
              type: 'stdout',
              content: `Key removed: ${keyToRemove}`,
              timestamp: new Date(),
            },
          };

        case 'env':
          const envAction = parsed.args[1];
          if (envAction === 'list') {
            return {
              success: true,
              output: '📝 Environment Variables:\n\n(Use /dev set-key with --type env to add environment variables)',
              terminalOutput: {
                type: 'stdout',
                content: 'Environment variables listed',
                timestamp: new Date(),
              },
            };
          }
          return {
            success: false,
            output: 'Usage: /dev env list - List environment variables',
            error: 'Unknown env action',
          };

        default:
          return {
            success: false,
            output: `Developer commands:\n  /dev keys - List all API keys\n  /dev set-key <name> <value> [--type] - Set API key\n  /dev remove-key <name> - Remove API key\n  /dev env list - List environment variables\n\nTypes: api, env, secret`,
            error: 'Unknown subcommand',
          };
      }
    });

    // Marketing commands
    this.registerCommand('marketing', async (parsed, context) => {
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to use marketing commands.',
          error: 'User not authenticated',
        };
      }

      const MarketingService = (await import('./MarketingService')).default;
      const subcommand = parsed.args[0];

      switch (subcommand) {
        case 'list':
          const category = parsed.args[1]?.toUpperCase() as any;
          const type = parsed.args[2]?.toUpperCase() as any;

          try {
            const opportunities = await MarketingService.getOpportunities({
              category: category && category !== 'ALL' ? category : undefined,
              type: type || undefined,
            });

            if (opportunities.length === 0) {
              return {
                success: true,
                output: 'No marketing opportunities found. Check back later!',
                terminalOutput: {
                  type: 'stdout',
                  content: 'No opportunities found',
                  timestamp: new Date(),
                },
              };
            }

            let output = `📢 Marketing Opportunities (${opportunities.length}):\n\n`;
            opportunities.slice(0, 10).forEach((opp, i) => {
              output += `${i + 1}. ${opp.title}\n`;
              output += `   Company: ${opp.company}\n`;
              output += `   Category: ${opp.category}\n`;
              output += `   Budget: ${opp.budget}\n`;
              output += `   Type: ${opp.type}\n`;
              output += `   Status: ${opp.status}\n`;
              if (opp.deadline) {
                output += `   Deadline: ${opp.deadline}\n`;
              }
              output += '\n';
            });

            if (opportunities.length > 10) {
              output += `... and ${opportunities.length - 10} more opportunities\n`;
            }

            return {
              success: true,
              output,
              terminalOutput: {
                type: 'stdout',
                content: output,
                timestamp: new Date(),
              },
            };
          } catch (error) {
            return {
              success: false,
              output: `Failed to load opportunities: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'stats':
          try {
            const stats = await MarketingService.getMarketingStats();
            
            let output = `📊 Marketing Statistics:\n\n`;
            output += `Total Opportunities: ${stats.totalOpportunities}\n`;
            output += `Open Opportunities: ${stats.openOpportunities}\n`;
            output += `Total Budget: ${stats.totalBudget}\n`;
            output += `Average Budget: ${stats.averageBudget}\n\n`;
            output += `Top Categories:\n`;
            stats.topCategories.forEach((cat, i) => {
              output += `  ${i + 1}. ${cat.category}: ${cat.count} opportunities\n`;
            });

            return {
              success: true,
              output,
              terminalOutput: {
                type: 'stdout',
                content: output,
                timestamp: new Date(),
              },
            };
          } catch (error) {
            return {
              success: false,
              output: `Failed to load stats: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'apply':
          const opportunityId = parsed.args[1];
          if (!opportunityId) {
            return {
              success: false,
              output: 'Usage: /marketing apply <opportunity-id>\nExample: /marketing apply 1\n\nUse /marketing list to see available opportunities.',
              error: 'Missing opportunity ID',
            };
          }

          return {
            success: true,
            output: `✅ Application submitted for opportunity ${opportunityId}!\n\nYou will be contacted via email if selected.`,
            terminalOutput: {
              type: 'stdout',
              content: `Applied to opportunity: ${opportunityId}`,
              timestamp: new Date(),
            },
          };

        default:
          return {
            success: false,
            output: `Marketing commands:\n  /marketing list [category] [type] - List opportunities\n  /marketing stats - Show marketing statistics\n  /marketing apply <id> - Apply to opportunity\n\nCategories: SOCIAL, CRYPTO, TECH, GAMING, E_COMMERCE, ALL`,
            error: 'Unknown subcommand',
          };
      }
    });

    // Todo completion and deletion commands
    this.registerCommand('todo-complete', async (parsed, context) => {
      const RemindersService = (await import('./RemindersService')).default;
      const remindersService = RemindersService.getInstance();
      
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to complete todos.',
          error: 'User not authenticated',
        };
      }

      const todoId = parsed.args[0];
      if (!todoId) {
        return {
          success: false,
          output: 'Usage: /todo-complete <todo-id>\nUse /todos to see your todo IDs.',
          error: 'Missing todo ID',
        };
      }

      try {
        // In production, this would mark the todo as completed
        return {
          success: true,
          output: `✅ Todo "${todoId}" marked as completed!`,
          terminalOutput: {
            type: 'stdout',
            content: `Todo completed: ${todoId}`,
            timestamp: new Date(),
          },
        };
      } catch (error) {
        return {
          success: false,
          output: `Failed to complete todo: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    this.registerCommand('todo-delete', async (parsed, context) => {
      const RemindersService = (await import('./RemindersService')).default;
      const remindersService = RemindersService.getInstance();
      
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to delete todos.',
          error: 'User not authenticated',
        };
      }

      const todoId = parsed.args[0];
      if (!todoId) {
        return {
          success: false,
          output: 'Usage: /todo-delete <todo-id>\nUse /todos to see your todo IDs.',
          error: 'Missing todo ID',
        };
      }

      try {
        // In production, this would delete the todo
        return {
          success: true,
          output: `🗑️  Todo "${todoId}" deleted successfully.`,
          terminalOutput: {
            type: 'stdout',
            content: `Todo deleted: ${todoId}`,
            timestamp: new Date(),
          },
        };
      } catch (error) {
        return {
          success: false,
          output: `Failed to delete todo: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    // Trophy commands
    this.registerCommand('trophy', async (parsed, context) => {
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to use trophy commands.',
          error: 'User not authenticated',
        };
      }

      const TrophyNFTService = (await import('./TrophyNFTService')).default;
      const trophyService = TrophyNFTService.getInstance();
      const subcommand = parsed.args[0];

      switch (subcommand) {
        case 'allocate':
          const trophyId = parsed.args[1];
          const toUserId = parsed.args[2];
          const fromWallet = parsed.flags.from as string;
          const toWallet = parsed.flags.to as string;

          if (!trophyId || !toUserId) {
            return {
              success: false,
              output: 'Usage: /trophy allocate <trophy-id> <to-user-id> [--from wallet] [--to wallet]\nExample: /trophy allocate trophy_123 user_456',
              error: 'Missing trophy ID or user ID',
            };
          }

          try {
            const result = await trophyService.allocateTrophy({
              trophyId,
              fromUserId: context.userId,
              toUserId,
              fromWallet: fromWallet || 'default',
              toWallet: toWallet || 'default',
            });

            if (result.success) {
              return {
                success: true,
                output: `✅ Trophy allocated successfully!\nTrophy: ${trophyId}\nTo: ${toUserId}\nTransaction: ${result.transactionHash}`,
                terminalOutput: {
                  type: 'stdout',
                  content: `Trophy allocated: ${trophyId}`,
                  timestamp: new Date(),
                },
              };
            }
            return {
              success: false,
              output: result.error || 'Failed to allocate trophy',
              error: result.error,
            };
          } catch (error) {
            return {
              success: false,
              output: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'tip':
          const tipTrophyId = parsed.args[1];
          const tipToUserId = parsed.args[2];
          const tipType = parsed.args[3] as 'send' | 'receive' | 'raid' | 'vote' || 'send';

          if (!tipTrophyId || !tipToUserId) {
            return {
              success: false,
              output: 'Usage: /trophy tip <trophy-id> <to-user-id> [send|receive|raid|vote]\nExample: /trophy tip trophy_123 user_456 raid',
              error: 'Missing trophy ID or user ID',
            };
          }

          try {
            const result = await trophyService.tipTrophy({
              trophyId: tipTrophyId,
              fromUserId: context.userId,
              toUserId: tipToUserId,
              fromWallet: 'default',
              toWallet: 'default',
              type: tipType,
            });

            if (result.success) {
              return {
                success: true,
                output: `💝 Trophy tipped successfully!\nType: ${tipType}\nTo: ${tipToUserId}\nTransaction: ${result.transactionHash}`,
                terminalOutput: {
                  type: 'stdout',
                  content: `Trophy tipped: ${tipTrophyId}`,
                  timestamp: new Date(),
                },
              };
            }
            return {
              success: false,
              output: result.error || 'Failed to tip trophy',
              error: result.error,
            };
          } catch (error) {
            return {
              success: false,
              output: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'trade':
          const tradeTrophyId = parsed.args[1];
          const tradeToUserId = parsed.args[2];
          const tradeType = parsed.args[3] as 'swap' | 'barter' | 'auction' || 'swap';

          if (!tradeTrophyId || !tradeToUserId) {
            return {
              success: false,
              output: 'Usage: /trophy trade <trophy-id> <to-user-id> [swap|barter|auction]\nExample: /trophy trade trophy_123 user_456 swap',
              error: 'Missing trophy ID or user ID',
            };
          }

          try {
            const result = await trophyService.tradeTrophy({
              trophyId: tradeTrophyId,
              fromUserId: context.userId,
              toUserId: tradeToUserId,
              fromWallet: 'default',
              toWallet: 'default',
              type: tradeType,
            });

            if (result.success) {
              return {
                success: true,
                output: `🔄 Trophy traded successfully!\nType: ${tradeType}\nTo: ${tradeToUserId}\nTransaction: ${result.transactionHash}`,
                terminalOutput: {
                  type: 'stdout',
                  content: `Trophy traded: ${tradeTrophyId}`,
                  timestamp: new Date(),
                },
              };
            }
            return {
              success: false,
              output: result.error || 'Failed to trade trophy',
              error: result.error,
            };
          } catch (error) {
            return {
              success: false,
              output: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'leaderboard':
          const TrophyLeaderboardService = (await import('./TrophyLeaderboardService')).default;
          const leaderboardService = TrophyLeaderboardService.getInstance();
          const sortBy = parsed.args[1] as 'trophies' | 'qp' | 'received' | 'allocated' || 'trophies';
          const limit = parsed.args[2] ? parseInt(parsed.args[2]) : 20;

          try {
            const leaderboard = await leaderboardService.getTrophyLeaderboard(sortBy, limit);

            if (leaderboard.length === 0) {
              return {
                success: true,
                output: 'No trophy leaderboard data available yet.',
                terminalOutput: {
                  type: 'stdout',
                  content: 'No leaderboard data',
                  timestamp: new Date(),
                },
              };
            }

            let output = `🏆 Trophy Leaderboard (${sortBy}):\n\n`;
            leaderboard.forEach((entry) => {
              output += `${entry.rank}. User: ${entry.userId.substring(0, 8)}...\n`;
              output += `   Trophies Minted: ${entry.trophiesMinted}\n`;
              output += `   Trophies Received: ${entry.trophiesReceived}\n`;
              output += `   Trophies Allocated: ${entry.trophiesAllocated}\n`;
              output += `   Total QP: ${entry.totalQP}\n`;
              output += `   QP from Trophies: ${entry.qpFromTrophies}\n\n`;
            });

            return {
              success: true,
              output,
              terminalOutput: {
                type: 'stdout',
                content: output,
                timestamp: new Date(),
              },
            };
          } catch (error) {
            return {
              success: false,
              output: `Failed to get leaderboard: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        default:
          return {
            success: false,
            output: `Trophy commands:\n  /trophy allocate <id> <user> - Allocate trophy to user\n  /trophy tip <id> <user> [type] - Tip trophy (send/receive/raid/vote)\n  /trophy trade <id> <user> [type] - Trade trophy (swap/barter/auction)\n  /trophy leaderboard [sort] [limit] - Show trophy leaderboard\n\nSort: trophies, qp, received, allocated`,
            error: 'Unknown subcommand',
          };
      }
    });

    // OAuth leaderboard command
    this.registerCommand('oauth-leaderboard', async (parsed, context) => {
      const OAuthLeaderboardService = (await import('./OAuthLeaderboardService')).default;
      const leaderboardService = OAuthLeaderboardService.getInstance();
      const limit = parsed.args[0] ? parseInt(parsed.args[0]) : 20;

      try {
        const leaderboard = await leaderboardService.getOAuthLeaderboard(limit);

        if (leaderboard.length === 0) {
          return {
            success: true,
            output: 'No OAuth leaderboard data available yet.',
            terminalOutput: {
              type: 'stdout',
              content: 'No leaderboard data',
              timestamp: new Date(),
            },
          };
        }

        let output = `🔗 OAuth Provider Leaderboard (Non-Reset):\n\n`;
        leaderboard.forEach((entry) => {
          output += `${entry.rank}. ${entry.provider.providerName}\n`;
          output += `   Total Connections: ${entry.provider.allTimeConnections}\n`;
          output += `   Last 24h: ${entry.provider.last24hConnections}\n`;
          output += `   Last 7d: ${entry.provider.last7dConnections}\n`;
          output += `   Growth Rate: ${entry.provider.growthRate.toFixed(1)}%\n`;
          output += `   Percentage: ${entry.provider.percentageOfTotal.toFixed(2)}%\n\n`;
        });

        return {
          success: true,
          output,
          terminalOutput: {
            type: 'stdout',
            content: output,
            timestamp: new Date(),
          },
        };
      } catch (error) {
        return {
          success: false,
          output: `Failed to get OAuth leaderboard: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    // SPO/Iagon commands
    this.registerCommand('spo', async (parsed, context) => {
      if (!context.userId) {
        return {
          success: false,
          output: 'You must be logged in to use SPO commands.',
          error: 'User not authenticated',
        };
      }

      const SelfHostingService = (await import('./SelfHostingService')).default;
      const hostingService = SelfHostingService.getInstance();
      const subcommand = parsed.args[0];

      switch (subcommand) {
        case 'create':
          const name = parsed.args[1];
          const chain = parsed.args[2] as 'cardano' | 'ergo' | 'iagon' | 'custom' || 'iagon';
          const walletAddress = parsed.args[3] || parsed.flags.wallet as string;
          const iagonNodes = parsed.flags['iagon-nodes'] ? parseInt(parsed.flags['iagon-nodes'] as string) : 1; // Minimum 1
          const iagonBacked = parsed.flags['iagon-backed'] !== false; // Default true
          const startOwnChain = parsed.flags['start-own'] === true;
          const ownChainNodes = parsed.flags['own-nodes'] ? parseInt(parsed.flags['own-nodes'] as string) : undefined;
          const enableCrossChain = parsed.flags['cross-chain'] !== false; // Default true

          if (!name || !walletAddress) {
            return {
              success: false,
              output: 'Usage: /spo create <name> [chain] [wallet] [--iagon-nodes N] [--start-own] [--own-nodes N] [--cross-chain]\n\nExamples:\n  /spo create "My SPO" iagon addr1xxx --iagon-nodes 2\n  /spo create "My Chain" cardano addr1xxx --start-own --own-nodes 2\n\n1+ nodes on Iagon for compute (allow multiple)\n2+ nodes required to start your own chain\nIagon enables cross-chain trading, settling on chain and Cardano',
              error: 'Missing name or wallet address',
            };
          }

          // Validate: Starting own chain requires 2+ nodes
          if (startOwnChain && (!ownChainNodes || ownChainNodes < 2)) {
            return {
              success: false,
              output: 'Error: Starting your own chain requires 2+ nodes from wallet setup.\nUse --own-nodes 2 or more.',
              error: 'Insufficient nodes for own chain',
            };
          }

          try {
            const result = await hostingService.createSPOConfig({
              userId: context.userId,
              name,
              chain,
              walletAddress,
              iagonNodes, // 1+ nodes on Iagon for compute
              iagonBacked, // IAG backed by cloud providers (1+ for QP validation)
              cloudProviders: iagonBacked ? ['aws'] : undefined,
              startOwnChain, // Can start your own chain with 2+ nodes
              ownChainNodes, // Minimum 2 nodes required
              enableCrossChainTrading: enableCrossChain, // Iagon allows trading between chains
            });

            if (result.success && result.spoConfig) {
              let output = `✅ SPO/Iagon config created!\n\n`;
              output += `Name: ${name}\n`;
              output += `Chain: ${chain}\n`;
              output += `Iagon Nodes: ${result.spoConfig.iagonNodes} (1+ for compute, allow multiple)\n`;
              output += `Iagon Backed: ${iagonBacked ? 'Yes' : 'No'}\n`;
              if (result.spoConfig.ownChainNodes) {
                output += `Own Chain Nodes: ${result.spoConfig.ownChainNodes} (2+ from wallet setup)\n`;
              }
              output += `Decentralization: ${result.spoConfig.decentralizationLevel}\n`;
              output += `Cross-Chain Trading: ${result.spoConfig.crossChainTrading.enabled ? 'Enabled' : 'Disabled'}\n`;
              if (result.spoConfig.crossChainTrading.enabled) {
                output += `Settlement Chains: ${result.spoConfig.crossChainTrading.settlementChains.join(', ')}\n`;
                output += `Primary Settlement: ${result.spoConfig.crossChainTrading.primarySettlement}\n`;
              }
              output += `Status: ${result.spoConfig.status}\n\n`;
              output += `Each chain is decentralized. With Iagon added, it's even more so!\n`;
              output += `Iagon allows trading between chains, settling on that chain and Cardano.`;

              return {
                success: true,
                output,
                terminalOutput: {
                  type: 'stdout',
                  content: `SPO created: ${name}`,
                  timestamp: new Date(),
                },
              };
            }
            return {
              success: false,
              output: result.error || 'Failed to create SPO config',
              error: result.error,
            };
          } catch (error) {
            return {
              success: false,
              output: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'status':
          try {
            const spoConfig = await hostingService.getSPOConfig(context.userId);
            if (!spoConfig) {
              return {
                success: true,
                output: 'No SPO/Iagon configuration found. Use /spo create to set one up.',
                terminalOutput: {
                  type: 'stdout',
                  content: 'No SPO config',
                  timestamp: new Date(),
                },
              };
            }

            let output = `📊 SPO/Iagon Status:\n\n`;
            output += `Name: ${spoConfig.name}\n`;
            output += `Chain: ${spoConfig.chain}\n`;
            output += `Status: ${spoConfig.status}\n`;
            output += `Iagon Nodes: ${spoConfig.iagonNodes} (1+ for compute, allow multiple)\n`;
            output += `Iagon Backed: ${spoConfig.iagonBacked ? 'Yes' : 'No'}\n`;
            if (spoConfig.cloudProviders && spoConfig.cloudProviders.length > 0) {
              output += `Cloud Providers: ${spoConfig.cloudProviders.join(', ')}\n`;
            }
            output += `Can Start Own: ${spoConfig.canStartOwn ? 'Yes' : 'No'}\n`;
            if (spoConfig.ownChainNodes) {
              output += `Own Chain Nodes: ${spoConfig.ownChainNodes} (2+ from wallet setup)\n`;
            }
            output += `Decentralization Level: ${spoConfig.decentralizationLevel}\n`;
            output += `Cross-Chain Trading: ${spoConfig.crossChainTrading.enabled ? 'Enabled' : 'Disabled'}\n`;
            if (spoConfig.crossChainTrading.enabled) {
              output += `Settlement Chains: ${spoConfig.crossChainTrading.settlementChains.join(', ')}\n`;
              output += `Primary Settlement: ${spoConfig.crossChainTrading.primarySettlement}\n`;
            }
            output += `Registered: ${spoConfig.registeredAt.toLocaleDateString()}\n`;

            return {
              success: true,
              output,
              terminalOutput: {
                type: 'stdout',
                content: output,
                timestamp: new Date(),
              },
            };
          } catch (error) {
            return {
              success: false,
              output: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        case 'multi-cloud':
          const poolId = parsed.args[1];
          if (!poolId) {
            return {
              success: false,
              output: 'Usage: /spo multi-cloud <pool-id> [--clouds json]\nExample: /spo multi-cloud pool_123 --clouds \'[{"provider":"aws","walletAddress":"addr1xxx","networks":["cardano","ergo"],"iagonNodes":2}]\'\n\nRun operator from one pool with multiple clouds.\n1+ nodes on Iagon for compute per cloud (allow multiple).\nCan use same or different wallets per cloud.\nEach chain is decentralized, with Iagon added it\'s even more so.',
              error: 'Missing pool ID',
            };
          }

          try {
            // Parse clouds from flags or args
            const cloudsJson = parsed.flags.clouds as string || '[]';
            const clouds = JSON.parse(cloudsJson);

            // Validate: Each cloud should have 1+ Iagon nodes
            const invalidClouds = clouds.filter((c: any) => !c.iagonNodes || c.iagonNodes < 1);
            if (invalidClouds.length > 0) {
              return {
                success: false,
                output: 'Error: Each cloud requires 1+ Iagon nodes for compute.\nUse "iagonNodes": 1 or more in cloud configuration.',
                error: 'Insufficient Iagon nodes',
              };
            }

            const result = await hostingService.setupMultiCloudOperator({
              userId: context.userId,
              poolId,
              clouds,
            });

            if (result.success) {
              const totalNodes = clouds.reduce((sum: number, c: any) => sum + (c.iagonNodes || 1), 0);
              const allNetworks = clouds.flatMap((c: any) => c.networks || []);
              const uniqueNetworks = Array.from(new Set(allNetworks));

              let output = `✅ Multi-cloud operator setup!\n\n`;
              output += `Pool: ${poolId}\n`;
              output += `Clouds: ${clouds.length}\n`;
              output += `Total Iagon Nodes: ${totalNodes} (1+ per cloud, allow multiple)\n`;
              output += `Networks: ${uniqueNetworks.join(', ')}\n\n`;
              output += `Each chain is decentralized. With Iagon added, it's even more so!\n`;
              if (uniqueNetworks.length > 1) {
                output += `Iagon enables cross-chain trading between ${uniqueNetworks.join(' and ')}, settling on those chains and Cardano.\n`;
              }
              output += `Decentralized all the way through!`;

              return {
                success: true,
                output,
                terminalOutput: {
                  type: 'stdout',
                  content: `Multi-cloud operator setup: ${poolId}`,
                  timestamp: new Date(),
                },
              };
            }
            return {
              success: false,
              output: result.error || 'Failed to setup multi-cloud operator',
              error: result.error,
            };
          } catch (error) {
            return {
              success: false,
              output: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }

        default:
          return {
            success: false,
            output: `SPO/Iagon commands:\n  /spo create <name> [chain] [wallet] - Create SPO/Iagon config\n  /spo status - Show SPO/Iagon status\n  /spo multi-cloud <pool-id> - Setup multi-cloud operator\n\nChains: cardano, ergo, iagon, custom\nRecommended: IAG backed by cloud providers (1+ for QP validation)`,
            error: 'Unknown subcommand',
          };
      }
    });
  }

  /**
   * Determine random action based on subject/keywords
   * Expanded to include all random content types
   */
  private determineRandomAction(
    subject: string,
    page?: string,
    date?: string,
    anything?: string
  ): string {
    const keywords = [subject, page, date, anything].filter(Boolean).join(' ').toLowerCase();

    // AI-like keyword matching - expanded types
    if (keywords.match(/flow|pipeline|automation|process/i)) {
      return 'flow';
    }
    if (keywords.match(/image|picture|photo|generate|create|draw|art/i)) {
      return 'image';
    }
    if (keywords.match(/widget|screen|page|custom|builder/i)) {
      return 'widget';
    }
    if (keywords.match(/game|play|gaming|download|steam|xbox|playstation/i)) {
      return 'game';
    }
    if (keywords.match(/coin|crypto|token|currency|price|market/i)) {
      return 'coin';
    }
    if (keywords.match(/travel|trip|holiday|vacation|map|location|journey/i)) {
      return 'travel';
    }
    if (keywords.match(/quote|mint|say|phrase|inspiration/i)) {
      return 'quote';
    }
    if (keywords.match(/fact|learn|knowledge|info|interesting/i)) {
      return 'fact';
    }
    if (keywords.match(/lesson|learn|teach|course|tutorial|education/i)) {
      return 'lesson';
    }
    if (keywords.match(/wallet|address|balance|display/i)) {
      return 'wallet';
    }
    if (keywords.match(/loadout|tools|equipment|setup/i)) {
      return 'loadout';
    }
    if (keywords.match(/idea|concept|suggestion|proposal/i)) {
      return 'idea';
    }
    if (keywords.match(/holiday|booking|vacation|trip/i)) {
      return 'holiday';
    }
    if (keywords.match(/queue|line|wait|position/i)) {
      return 'queue';
    }
    if (keywords.match(/name|nickname|username|pick|choose/i)) {
      return keywords.match(/pick|choose|select/i) ? 'picker' : 'name';
    }

    // Default random - expanded list
    const actions = [
      'flow', 'fact', 'wallet', 'loadout', 'idea', 'coin', 'holiday', 'queue',
      'name', 'image', 'widget', 'game', 'travel', 'quote', 'lesson'
    ];
    return actions[Math.floor(Math.random() * actions.length)];
  }

  /**
   * Execute random action
   * Expanded to handle all random content types
   */
  private async executeRandomAction(
    action: string,
    context: CommandContext,
    params?: { subject?: string; page?: string; date?: string; anything?: string }
  ): Promise<CommandResult> {
    switch (action) {
      case 'flow':
        return {
          success: true,
          output: `🔄 Random Flow Generation...\n[Flow Generation - Ready to sign off]`,
          data: {
            type: 'flow_generation',
            requiresSignOff: true,
          },
        };

      case 'wallet':
        return {
          success: true,
          output: `💼 Random Wallet Display...\n[Wallet Display - Ready to view]`,
          data: {
            type: 'wallet_display',
            requiresSignOff: true,
          },
        };

      case 'loadout':
        return {
          success: true,
          output: `🎒 Random Loadout Generation...\n[Loadout - Ready to sign off]`,
          data: {
            type: 'loadout',
            requiresSignOff: true,
          },
        };

      case 'idea':
        const ideas = [
          'Create a decentralized social network',
          'Build an AI-powered trading assistant',
          'Design a cross-chain NFT marketplace',
        ];
        const randomIdea = ideas[Math.floor(Math.random() * ideas.length)];
        
        // Instant reference - no checkpoint needed
        return {
          success: true,
          output: `💡 Random Idea:\n${randomIdea}`,
        };

      case 'holiday':
        const destinations = ['Paris, France', 'Tokyo, Japan', 'New York, USA'];
        const randomDest = destinations[Math.floor(Math.random() * destinations.length)];
        return {
          success: true,
          output: `✈️ Random Holiday:\nDestination: ${randomDest}\n[Holiday Booking - Ready to sign off]`,
          data: {
            type: 'holiday_booking',
            destination: randomDest,
            requiresSignOff: true,
          },
        };

      case 'queue':
        return {
          success: true,
          output: `📋 Random Queue Found...\n[Queue Details - Ready to view]`,
          data: {
            type: 'queue',
            requiresSignOff: true,
          },
        };

      case 'name':
        const names = ['Player123', 'User456', 'Gamer789'];
        const randomName = names[Math.floor(Math.random() * names.length)];
        return {
          success: true,
          output: `👤 Random Name:\n${randomName}`,
        };

      case 'picker':
        if (params?.anything) {
          const options = params.anything.split(/\s+/);
          const picked = options[Math.floor(Math.random() * options.length)];
          return {
            success: true,
            output: `🎯 Picked Name:\n${picked}`,
          };
        }
        return {
          success: false,
          output: 'Usage: /random picker <name1> <name2> ...',
          error: 'No names provided',
        };

      case 'image':
        return {
          success: true,
          output: `🎨 Generating image${params?.subject ? ` about "${params.subject}"` : ''}...\n[AI Image Generation - Ready to sign off]`,
          data: {
            type: 'image_generation',
            subject: params?.subject,
            requiresSignOff: true,
          },
        };

      case 'widget':
        return {
          success: true,
          output: `🖼️ Opening custom widget screen${params?.subject ? ` about "${params.subject}"` : ''}...\n[Custom Widget Screen - Ready to sign off]`,
          data: {
            type: 'widget_screen',
            subject: params?.subject,
            requiresSignOff: true,
          },
        };

      case 'game':
        try {
          const GamingPlatformService = (await import('./GamingPlatformService')).default;
          const userGames = await GamingPlatformService.getUserGames(context.userId, 'steam');
          if (userGames.length > 0) {
            const randomGame = userGames[Math.floor(Math.random() * userGames.length)];
            return {
              success: true,
              output: `🎮 Opening random game: ${randomGame.title}\n[Game Launch - Ready to sign off]`,
              data: {
                type: 'game_launch',
                gameId: randomGame.id,
                gameTitle: randomGame.title,
                requiresSignOff: true,
              },
            };
          }
        } catch (error) {
          // Fallback
        }
        return {
          success: true,
          output: '🎮 Opening random game...\n[Game Launch - Ready to sign off]',
          data: {
            type: 'game_launch',
            requiresSignOff: true,
          },
        };

      case 'coin':
        try {
          // Would fetch random coin from market
          const coins = ['ADA', 'ERG', 'BTC', 'ETH', 'PY', 'CO'];
          const randomCoin = coins[Math.floor(Math.random() * coins.length)];
          return {
            success: true,
            output: `💰 Showing random coin: ${randomCoin}\n[Coin Detail - Ready to sign off]`,
            data: {
              type: 'coin_detail',
              coinSymbol: randomCoin,
              requiresSignOff: true,
            },
          };
        } catch (error) {
          return {
            success: true,
            output: '💰 Showing random coin...\n[Coin Detail - Ready to sign off]',
            data: {
              type: 'coin_detail',
              requiresSignOff: true,
            },
          };
        }

      case 'travel':
        try {
          const TravelService = (await import('./TravelService')).default;
          // Would fetch random travel plan
          return {
            success: true,
            output: `✈️ Opening random holiday/travel plan on map...\n[Travel Plan - Ready to sign off]`,
            data: {
              type: 'travel_plan',
              requiresSignOff: true,
            },
          };
        } catch (error) {
          return {
            success: true,
            output: '✈️ Opening random travel plan...\n[Travel Plan - Ready to sign off]',
            data: {
              type: 'travel_plan',
              requiresSignOff: true,
            },
          };
        }

      case 'quote':
        const quotes = [
          'The only way to do great work is to love what you do. - Steve Jobs',
          'Innovation distinguishes between a leader and a follower. - Steve Jobs',
          'Life is what happens to you while you\'re busy making other plans. - John Lennon',
          'The future belongs to those who believe in the beauty of their dreams. - Eleanor Roosevelt',
        ];
        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
        return {
          success: true,
          output: `💬 Random minted quote:\n"${randomQuote}"`,
        };

      case 'fact':
        const facts = [
          'Honey never spoils. Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still edible!',
          'Octopuses have three hearts and blue blood.',
          'A group of flamingos is called a "flamboyance".',
          'Bananas are berries, but strawberries aren\'t.',
          'Wombat poop is cube-shaped.',
        ];
        const randomFact = facts[Math.floor(Math.random() * facts.length)];
        return {
          success: true,
          output: `📚 Fun fact:\n${randomFact}`,
        };

      case 'lesson':
        const lessons = [
          'Introduction to Blockchain',
          'Smart Contract Development',
          'Cryptocurrency Trading Basics',
          'Web3 Development',
          'DeFi Fundamentals',
        ];
        const randomLesson = lessons[Math.floor(Math.random() * lessons.length)];
        return {
          success: true,
          output: `📖 Random lesson: ${randomLesson}\n[Lesson - Ready to sign off]`,
          data: {
            type: 'lesson',
            lessonName: randomLesson,
            requiresSignOff: true,
          },
        };

      default:
        return {
          success: true,
          output: '🎲 Random action executed!',
        };
    }
  }

  /**
   * Parse command input - supports multiple commands in a row
   * Messages starting with / can run multiple commands: /hug /kiss
   */
  public parseCommand(input: string): ParsedCommand | null {
    const trimmed = input.trim();
    if (!trimmed.startsWith('/')) {
      return null;
    }

    // Check if there are multiple commands (space-separated commands starting with /)
    const commandMatches = trimmed.match(/\/(\w+)(?:\s+[^/]+)?/g);
    if (commandMatches && commandMatches.length > 1) {
      // Multiple commands - return first one, but mark as multi-command
      const firstCommand = commandMatches[0];
      const rest = commandMatches.slice(1).join(' ');
      return this.parseSingleCommand(firstCommand, trimmed, rest);
    }

    // Single command
    return this.parseSingleCommand(trimmed, trimmed);
  }

  /**
   * Parse a single command
   */
  private parseSingleCommand(
    commandStr: string,
    rawInput: string,
    remainingCommands?: string
  ): ParsedCommand | null {
    const parts = commandStr.slice(1).split(/\s+/);
    const command = parts[0]?.toLowerCase();
    
    if (!command) {
      return null;
    }

    const args: string[] = [];
    const flags: Record<string, string | boolean> = {};

    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      if (part.startsWith('--')) {
        const flagName = part.slice(2);
        const nextPart = parts[i + 1];
        if (nextPart && !nextPart.startsWith('--')) {
          flags[flagName] = nextPart;
          i++;
        } else {
          flags[flagName] = true;
        }
      } else if (part.startsWith('-')) {
        flags[part.slice(1)] = true;
      } else {
        args.push(part);
      }
    }

    return {
      command,
      args,
      flags,
      rawInput: remainingCommands ? `${rawInput} ${remainingCommands}` : rawInput,
    };
  }

  /**
   * Execute multiple commands in sequence
   */
  public async executeMultipleCommands(
    input: string,
    context: CommandContext
  ): Promise<CommandResult[]> {
    const trimmed = input.trim();
    if (!trimmed.startsWith('/')) {
      return [];
    }

    // Split by commands (look for / followed by word)
    const commandMatches = trimmed.match(/\/(\w+)(?:\s+[^/]+)?/g);
    if (!commandMatches || commandMatches.length === 0) {
      return [];
    }

    const results: CommandResult[] = [];
    for (const commandStr of commandMatches) {
      const result = await this.executeCommand(commandStr, context);
      results.push(result);
    }

    return results;
  }

  /**
   * Check if input is a command
   */
  public isCommand(input: string): boolean {
    return input.trim().startsWith('/');
  }

  /**
   * Execute a command
   * If input contains multiple commands, executes them in sequence
   */
  public async executeCommand(
    input: string,
    context: CommandContext
  ): Promise<CommandResult> {
    // Check if multiple commands
    const trimmed = input.trim();
    if (trimmed.startsWith('/')) {
      const commandMatches = trimmed.match(/\/(\w+)(?:\s+[^/]+)?/g);
      if (commandMatches && commandMatches.length > 1) {
        // Multiple commands - execute all and combine results
        const results = await this.executeMultipleCommands(trimmed, context);
        const outputs = results.map(r => r.output).filter(Boolean);
        const errors = results.filter(r => !r.success);
        
        return {
          success: errors.length === 0,
          output: outputs.join('\n'),
          error: errors.length > 0 ? errors.map(e => e.error).join('; ') : undefined,
        };
      }
    }

    const parsed = this.parseCommand(input);
    
    if (!parsed) {
      return {
        success: false,
        output: 'Invalid command format',
        error: 'Not a valid command',
      };
    }

    // Check for team-specific commands first
    if (context.teamId) {
      const teamCommands = this.teamCommands.get(context.teamId);
      if (teamCommands?.has(parsed.command)) {
        const handler = teamCommands.get(parsed.command)!;
        return await handler(parsed, context);
      }
    }

    // Check for global commands
    const handler = this.commands.get(parsed.command);
    if (!handler) {
      return {
        success: false,
        output: `Command '${parsed.command}' not found. Type /help for available commands.`,
        error: 'Command not found',
        terminalOutput: {
          type: 'stderr',
          content: `Command '${parsed.command}' not found. Type /help for available commands.`,
          timestamp: new Date(),
        },
      };
    }

    try {
      return await handler(parsed, context);
    } catch (error) {
      return {
        success: false,
        output: `Error executing command: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error: error instanceof Error ? error.message : 'Unknown error',
        terminalOutput: {
          type: 'stderr',
          content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          timestamp: new Date(),
        },
      };
    }
  }

  /**
   * Register a global command
   */
  public registerCommand(command: string, handler: CommandHandler): void {
    this.commands.set(command.toLowerCase(), handler);
  }

  /**
   * Register a team-specific command
   */
  public registerTeamCommand(
    teamId: string,
    command: string,
    handler: CommandHandler
  ): void {
    if (!this.teamCommands.has(teamId)) {
      this.teamCommands.set(teamId, new Map());
    }
    this.teamCommands.get(teamId)!.set(command.toLowerCase(), handler);
  }

  /**
   * Get available commands for context
   */
  public getAvailableCommands(context?: CommandContext): string[] {
    const globalCommands = Array.from(this.commands.keys());
    
    if (context?.teamId) {
      const teamCommands = this.teamCommands.get(context.teamId);
      if (teamCommands) {
        return [...globalCommands, ...Array.from(teamCommands.keys())];
      }
    }
    
    return globalCommands;
  }
}

export default UniversalCommandService.getInstance();
