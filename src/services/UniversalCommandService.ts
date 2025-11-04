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
      const availableCommands = Array.from(this.commands.keys()).join(', ');
      return {
        success: true,
        output: `Available commands: ${availableCommands}\n\nType /help <command> for more info about a specific command.`,
        terminalOutput: {
          type: 'stdout',
          content: `Available commands: ${availableCommands}\n\nType /help <command> for more info.`,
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
