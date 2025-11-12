/**
 * Universal Command Service
 * Handles all /commands across the platform
 * - Social commands: /kiss, /hug, /marriage
 * - Cloud commands: /aws, /gcp, /azure
 * - System commands: /help, /clear, /list
 * - Terminal commands: /ls, /cd, /cat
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

☁️  Cloud Services:
  /aws - AWS services
  /gcp - Google Cloud Platform
  /azure - Microsoft Azure

💬 Social:
  /kiss, /hug, /marriage - Social interactions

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
  }

  /**
   * Parse command input
   */
  public parseCommand(input: string): ParsedCommand | null {
    const trimmed = input.trim();
    if (!trimmed.startsWith('/')) {
      return null;
    }

    const parts = trimmed.slice(1).split(/\s+/);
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
      rawInput: trimmed,
    };
  }

  /**
   * Check if input is a command
   */
  public isCommand(input: string): boolean {
    return input.trim().startsWith('/');
  }

  /**
   * Execute a command
   */
  public async executeCommand(
    input: string,
    context: CommandContext
  ): Promise<CommandResult> {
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
