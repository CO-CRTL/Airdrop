/**
 * Chat Command Service
 * Handles // commands for chat interactions
 * Prevents clashes with external / commands
 * Smoother interactions without cross-wires
 */

export interface ChatCommand {
  command: string;
  aliases?: string[];
  description: string;
  category: 'app' | 'game' | 'stream' | 'creative' | 'fun' | 'random' | 'other';
  requiresAuth?: boolean;
  handler: (args: string[], context: ChatCommandContext) => Promise<ChatCommandResult>;
}

export interface ChatCommandContext {
  userId: string;
  chatId?: string;
  teamId?: string;
  walletAddress?: string;
}

export interface ChatCommandResult {
  success: boolean;
  output: string;
  data?: any;
  error?: string;
}

export interface ParsedChatCommand {
  command: string;
  args: string[];
  rawInput: string;
}

class ChatCommandService {
  private static instance: ChatCommandService;
  private commands: Map<string, ChatCommand> = new Map();

  private constructor() {
    this.initializeDefaultCommands();
  }

  public static getInstance(): ChatCommandService {
    if (!ChatCommandService.instance) {
      ChatCommandService.instance = new ChatCommandService();
    }
    return ChatCommandService.instance;
  }

  /**
   * Initialize default chat commands
   */
  private initializeDefaultCommands(): void {
    // //app command
    this.registerCommand({
      command: 'app',
      description: 'View multiplayer apps',
      category: 'app',
      handler: async (args, context) => {
        const appName = args[0];
        if (!appName) {
          return {
            success: false,
            output: 'Usage: //app <name>',
            error: 'Missing app name',
          };
        }

        try {
          const MultiplayerAppService = (await import('./MultiplayerAppService')).default;
          const app = await MultiplayerAppService.getApp(appName);
          
          return {
            success: true,
            output: `📱 Opening multiplayer app: ${appName}\n[App Viewer - Ready to sign off]`,
            data: {
              type: 'app_viewer',
              appName,
              requiresSignOff: true,
            },
          };
        } catch (error) {
          return {
            success: true,
            output: `📱 Opening multiplayer app: ${appName}\n[App Viewer - Ready to sign off]`,
            data: {
              type: 'app_viewer',
              appName,
              requiresSignOff: true,
            },
          };
        }
      },
    });

    // //game command
    this.registerCommand({
      command: 'game',
      description: 'Launch game in chat',
      category: 'game',
      handler: async (args, context) => {
        const gameName = args[0];
        if (!gameName) {
          return {
            success: false,
            output: 'Usage: //game <name>',
            error: 'Missing game name',
          };
        }

        return {
          success: true,
          output: `🎮 Launching game: ${gameName}\n[Game Session - Ready to sign off]`,
          data: {
            type: 'game_session',
            gameName,
            requiresSignOff: true,
          },
        };
      },
    });

    // //stream command - Discord live streaming
    this.registerCommand({
      command: 'stream',
      description: 'Discord live streaming (view in server)',
      category: 'stream',
      requiresAuth: true,
      handler: async (args, context) => {
        if (!context.userId) {
          return {
            success: false,
            output: 'You must be logged in to use //stream',
            error: 'Not authenticated',
          };
        }

        try {
          const DiscordStreamService = (await import('./DiscordStreamService')).default;
          const result = await DiscordStreamService.createStreamSession({
            userId: context.userId,
            accessibleFrom: ['live', 'watch', 'feed'],
          });

          return {
            success: true,
            output: `🎥 Discord stream session created!\nServer: ${result.discordServerId}\nChannel: ${result.discordChannelId}\nAccessible from: Live, Watch, Feed screens`,
            data: {
              type: 'discord_stream',
              streamId: result.streamId,
              discordChannelId: result.discordChannelId,
            },
          };
        } catch (error) {
          return {
            success: false,
            output: `Failed to create Discord stream: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //creative command - Invite people to canvas
    this.registerCommand({
      command: 'creative',
      description: 'Invite people to canvas (Creative page)',
      category: 'creative',
      requiresAuth: true,
      handler: async (args, context) => {
        if (!context.userId) {
          return {
            success: false,
            output: 'You must be logged in to use //creative',
            error: 'Not authenticated',
          };
        }

        try {
          const CreativeCanvasInviteService = (await import('./CreativeCanvasInviteService')).default;
          const invite = await CreativeCanvasInviteService.createCanvasInvite(context.userId, context.chatId);

          return {
            success: true,
            output: `🎨 Canvas invite created!\nInvite code: ${invite.inviteCode}\nShare this code to invite people to your canvas.\n[Creative Canvas - Ready to join]`,
            data: {
              type: 'canvas_invite',
              inviteCode: invite.inviteCode,
              canvasId: invite.canvasId,
            },
          };
        } catch (error) {
          return {
            success: false,
            output: `Failed to create canvas invite: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //fun command - Funny video from provider
    this.registerCommand({
      command: 'fun',
      description: 'Funny video from provider (OAuth)',
      category: 'fun',
      handler: async (args, context) => {
        try {
          const FunContentService = (await import('./FunContentService')).default;
          const video = await FunContentService.getFunnyVideo(context.userId);

          return {
            success: true,
            output: `😂 Funny video from ${video.provider}:\n${video.title}\n${video.url}`,
            data: {
              type: 'funny_video',
              video,
            },
          };
        } catch (error) {
          return {
            success: false,
            output: `Failed to get funny video: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //cheese command - Funny content from outside OAuth
    this.registerCommand({
      command: 'cheese',
      description: 'Find funny content from outside OAuth',
      category: 'fun',
      handler: async (args, context) => {
        try {
          const FunContentService = (await import('./FunContentService')).default;
          const content = await FunContentService.getCheeseContent();

          return {
            success: true,
            output: `🧀 Funny content found:\n${content.title}\n${content.url}\nSource: ${content.source}`,
            data: {
              type: 'cheese_content',
              content,
            },
          };
        } catch (error) {
          return {
            success: false,
            output: `Failed to get funny content: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //random command - All random content
    this.registerCommand({
      command: 'random',
      description: 'All random content generation',
      category: 'random',
      handler: async (args, context) => {
        const type = args[0]?.toLowerCase();
        
        try {
          const RandomContentService = (await import('./RandomContentService')).default;
          
          if (!type) {
            // Show random menu
            return {
              success: true,
              output: `🎲 Random Content Generator:\n\n//random flow - Random flow\n//random fact - Fun facts\n//random wallet - Random wallet display\n//random loadout - Temp loadout\n//random idea - Random idea\n//random coin - Coin market pages\n//random holiday - Holiday booking\n//random queue - Queue finding\n//random name - Name generator\n//random picker - Name picker\n//random [anything] - AI picks up on words`,
            };
          }

          // Route to specific random type
          const result = await RandomContentService.generateRandom(type, args.slice(1), context);
          return result;
        } catch (error) {
          return {
            success: false,
            output: `Failed to generate random content: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //channel command - Create channel in chat or widget screen
    this.registerCommand({
      command: 'channel',
      description: 'Create channel in chat or custom widget screen',
      category: 'other',
      requiresAuth: true,
      handler: async (args, context) => {
        if (!context.userId) {
          return {
            success: false,
            output: 'You must be logged in to use //channel',
            error: 'Not authenticated',
          };
        }

        const name = args[0];
        const type = args[1] as 'chat' | 'widget_screen' | 'live_stream' || 'chat';
        const description = args.slice(2).join(' ');

        if (!name) {
          return {
            success: false,
            output: 'Usage: //channel <name> [type] [description]\nTypes: chat, widget_screen, live_stream',
            error: 'Missing channel name',
          };
        }

        try {
          const ChatChannelService = (await import('./ChatChannelService')).default;
          const channel = await ChatChannelService.createChannel({
            name,
            description: description || undefined,
            type,
            createdBy: context.userId,
            chatId: context.chatId,
          });

          return {
            success: true,
            output: `📺 Channel created: ${channel.name}\nChannel ID: ${channel.channelId}\nType: ${channel.type}`,
            data: {
              type: 'channel_created',
              channel,
            },
          };
        } catch (error) {
          return {
            success: false,
            output: `Failed to create channel: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //watch command - Watch live from chat, navigates to custom widget screen
    this.registerCommand({
      command: 'watch',
      description: 'Watch live stream from chat (navigates to custom widget screen)',
      category: 'stream',
      handler: async (args, context) => {
        const streamId = args[0] || args.join(' ');

        if (!streamId) {
          return {
            success: false,
            output: 'Usage: //watch <stream_id> or //watch <channel_name>',
            error: 'Missing stream identifier',
          };
        }

        try {
          const CustomWidgetScreenService = (await import('./CustomWidgetScreenService')).default;
          
          // Create or get widget screen for live viewing
          const screen = await CustomWidgetScreenService.createCustomWidgetScreen({
            userId: context.userId || 'anonymous',
            userName: 'Live Viewer',
            name: `Live: ${streamId}`,
            description: 'Live stream viewing screen',
            category: 'live_stream',
            visibility: 'public',
          });

          return {
            success: true,
            output: `📺 Opening live stream: ${streamId}\n[Navigating to custom widget screen...]`,
            data: {
              type: 'live_view',
              streamId,
              widgetScreenId: screen.id,
              navigateTo: 'CustomWidgetScreen',
            },
          };
        } catch (error) {
          return {
            success: false,
            output: `Failed to open live stream: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //share command - Share with Link, Message, QR, Airdrop, or invite code
    this.registerCommand({
      command: 'share',
      description: 'Share content (Link, Message, QR, Airdrop, Invite Code)',
      category: 'other',
      handler: async (args, context) => {
        const shareType = args[0] as 'link' | 'message' | 'qr' | 'airdrop' | 'invite_code';
        const content = args.slice(1).join(' ');

        if (!shareType || !['link', 'message', 'qr', 'airdrop', 'invite_code'].includes(shareType)) {
          return {
            success: false,
            output: 'Usage: //share <type> [content]\nTypes: link, message, qr, airdrop, invite_code',
            error: 'Invalid share type',
          };
        }

        try {
          const SharingService = (await import('./SharingService')).default;
          const result = await SharingService.share({
            type: shareType,
            content: {
              description: content,
            },
          });

          if (result.success) {
            let output = `🔗 Share created (${shareType}):\n`;
            if (result.link) output += `Link: ${result.link}\n`;
            if (result.qrCode) output += `QR Code generated\n`;
            if (result.inviteCode) output += `Invite Code: ${result.inviteCode}\n`;

            return {
              success: true,
              output,
              data: {
                type: 'share_created',
                shareId: result.shareId,
                result,
              },
            };
          } else {
            return {
              success: false,
              output: `Failed to create share: ${result.error}`,
              error: result.error,
            };
          }
        } catch (error) {
          return {
            success: false,
            output: `Failed to share: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });

    // //ty command - Send random loving symbols
    this.registerCommand({
      command: 'ty',
      description: 'Send random loving symbols',
      category: 'fun',
      handler: async (args, context) => {
        const target = args[0];
        const count = args[1] ? parseInt(args[1], 10) : 5;
        
        if (!target) {
          return {
            success: false,
            output: 'Usage: //ty <@username> [count]',
            error: 'Missing target user',
          };
        }

        try {
          const TransactionFlowService = (await import('./TransactionFlowService')).default;
          const lovingSymbols = TransactionFlowService.generateTyResponse(count);
          
          return {
            success: true,
            output: `//ty ${target} ${lovingSymbols}`,
          };
        } catch (error) {
          // Fallback if service not available
          const fallbackSymbols = ['❤️', '💕', '💖', '💗', '💓'].slice(0, count).join(' ');
          return {
            success: true,
            output: `//ty ${target} ${fallbackSymbols}`,
          };
        }
      },
    });

    // //Peace command - Send peace symbols
    this.registerCommand({
      command: 'peace',
      description: 'Send peace symbols',
      category: 'fun',
      handler: async (args, context) => {
        const target = args[0];
        const count = args[1] ? parseInt(args[1], 10) : 5;
        
        if (!target) {
          return {
            success: false,
            output: 'Usage: //peace <@username> [count]',
            error: 'Missing target user',
          };
        }

        const peaceSymbols = ['☮️', '🕊️', '✌️', '🌍', '🌎', '🌏', '🌈', '✨', '💫', '🌟', '⭐', '🕯️', '🕊', '🙏', '🤝', '💙', '💚', '🤍'];
        const selectedSymbols: string[] = [];
        const availableSymbols = [...peaceSymbols];

        for (let i = 0; i < Math.min(count, availableSymbols.length); i++) {
          const randomIndex = Math.floor(Math.random() * availableSymbols.length);
          selectedSymbols.push(availableSymbols[randomIndex]);
          availableSymbols.splice(randomIndex, 1);
        }

        return {
          success: true,
          output: `//peace ${target} ${selectedSymbols.join(' ')}`,
        };
      },
    });

    // //Love command - Send love symbols
    this.registerCommand({
      command: 'love',
      description: 'Send love symbols',
      category: 'fun',
      handler: async (args, context) => {
        const target = args[0];
        const count = args[1] ? parseInt(args[1], 10) : 5;
        
        if (!target) {
          return {
            success: false,
            output: 'Usage: //love <@username> [count]',
            error: 'Missing target user',
          };
        }

        const loveSymbols = ['❤️', '💕', '💖', '💗', '💓', '💞', '💝', '💘', '💟', '💜', '💙', '💚', '💛', '🧡', '🤍', '🖤', '🤎', '💋', '😘', '😍', '🥰', '😻', '💑', '👫', '👭', '👬', '💏', '🌹', '🌺', '🌸', '🌻', '🌷', '🌼', '💐', '✨', '🌟', '⭐', '💫', '🌈', '🦄', '🎀', '🎁', '🎂', '🍰', '🍫', '🍬', '🍭', '🍯', '🥨', '🍪'];
        const selectedSymbols: string[] = [];
        const availableSymbols = [...loveSymbols];

        for (let i = 0; i < Math.min(count, availableSymbols.length); i++) {
          const randomIndex = Math.floor(Math.random() * availableSymbols.length);
          selectedSymbols.push(availableSymbols[randomIndex]);
          availableSymbols.splice(randomIndex, 1);
        }

        return {
          success: true,
          output: `//love ${target} ${selectedSymbols.join(' ')}`,
        };
      },
    });

    // //Unity command - Send unity symbols
    this.registerCommand({
      command: 'unity',
      description: 'Send unity symbols',
      category: 'fun',
      handler: async (args, context) => {
        const target = args[0];
        const count = args[1] ? parseInt(args[1], 10) : 5;
        
        if (!target) {
          return {
            success: false,
            output: 'Usage: //unity <@username> [count]',
            error: 'Missing target user',
          };
        }

        const unitySymbols = ['🤝', '👥', '👫', '👭', '👬', '🤝', '🤲', '🙌', '👏', '💪', '🤝', '🤜', '🤛', '✊', '👊', '🤝', '🌍', '🌎', '🌏', '🌐', '🔗', '🔗', '⛓️', '💫', '✨', '🌟', '⭐', '🌈', '🕊️', '☮️', '🤝', '💙', '💚', '💛', '🧡', '❤️', '💜', '🖤', '🤍'];
        const selectedSymbols: string[] = [];
        const availableSymbols = [...unitySymbols];

        for (let i = 0; i < Math.min(count, availableSymbols.length); i++) {
          const randomIndex = Math.floor(Math.random() * availableSymbols.length);
          selectedSymbols.push(availableSymbols[randomIndex]);
          availableSymbols.splice(randomIndex, 1);
        }

        return {
          success: true,
          output: `//unity ${target} ${selectedSymbols.join(' ')}`,
        };
      },
    });

    // //Respect command - Send respect/collaboration symbols
    this.registerCommand({
      command: 'respect',
      description: 'Send respect/collaboration symbols',
      category: 'fun',
      handler: async (args, context) => {
        const target = args[0];
        const count = args[1] ? parseInt(args[1], 10) : 5;
        
        if (!target) {
          return {
            success: false,
            output: 'Usage: //respect <@username> [count]',
            error: 'Missing target user',
          };
        }

        const respectSymbols = ['🙏', '👏', '💪', '🔥', '⭐', '🏆', '👑', '💎', '🌟', '✨', '🎖️', '🥇', '🥈', '🥉', '🏅', '🎗️', '🎖', '💯', '✅', '👍', '👌', '🤝', '🙌', '✊', '👊', '🤜', '🤛'];
        const selectedSymbols: string[] = [];
        const availableSymbols = [...respectSymbols];

        for (let i = 0; i < Math.min(count, availableSymbols.length); i++) {
          const randomIndex = Math.floor(Math.random() * availableSymbols.length);
          selectedSymbols.push(availableSymbols[randomIndex]);
          availableSymbols.splice(randomIndex, 1);
        }

        return {
          success: true,
          output: `//respect ${target} ${selectedSymbols.join(' ')}`,
        };
      },
    });

    // //help command
    this.registerCommand({
      command: 'help',
      description: 'Show chat command help',
      category: 'other',
      handler: async (args, context) => {
        const helpText = `💬 CHAT COMMANDS (// prefix):

📱 Apps & Games:
  //app <name> - View multiplayer apps
  //game <name> - Launch games

🎥 Streaming:
  //stream - Discord live streaming (view in server)
  //watch <stream_id> - Watch live (navigates to custom widget screen)

📺 Channels:
  //channel <name> [type] [description] - Create channel (chat/widget_screen/live_stream)

🎨 Creative:
  //creative - Invite people to canvas

🔗 Sharing:
  //share <type> [content] - Share (link/message/qr/airdrop/invite_code)

🎲 Fun:
  //fun - Funny video from provider
  //cheese - Funny content (outside OAuth)
  //ty <@username> [count] - Send random loving symbols
  //peace <@username> [count] - Send peace symbols
  //love <@username> [count] - Send love symbols
  //unity <@username> [count] - Send unity symbols
  //respect <@username> [count] - Send respect/collaboration symbols

🎲 Random:
  //random - Show random menu
  //random flow - Random flow generation
  //random wallet - Random wallet display
  //random loadout - Temp loadout
  //random idea - Random idea
  //random coin - Coin market pages
  //random holiday - Holiday booking
  //random queue - Queue finding
  //random name - Name generator
  //random picker - Name picker
  //random [anything] - AI picks up on words

💡 Tip: Type // to see suggestions, then type // again to jump to the second command!

Type //help <command> for more info.`;

        return {
          success: true,
          output: helpText,
        };
      },
    });
  }

  /**
   * Register a chat command
   */
  public registerCommand(command: ChatCommand): void {
    this.commands.set(command.command.toLowerCase(), command);
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.commands.set(alias.toLowerCase(), command);
      });
    }
  }

  /**
   * Parse chat command
   */
  public parseChatCommand(input: string): ParsedChatCommand | null {
    const trimmed = input.trim();
    if (!trimmed.startsWith('//')) {
      return null;
    }

    const parts = trimmed.slice(2).split(/\s+/);
    const command = parts[0]?.toLowerCase();
    
    if (!command) {
      return null;
    }

    return {
      command,
      args: parts.slice(1),
      rawInput: trimmed,
    };
  }

  /**
   * Check if input is a chat command
   */
  public isChatCommand(input: string): boolean {
    return input.trim().startsWith('//');
  }

  /**
   * Execute chat command
   */
  public async executeChatCommand(
    input: string,
    context: ChatCommandContext
  ): Promise<ChatCommandResult> {
    const parsed = this.parseChatCommand(input);
    
    if (!parsed) {
      return {
        success: false,
        output: 'Invalid chat command format',
        error: 'Not a valid // command',
      };
    }

    const chatCommand = this.commands.get(parsed.command);
    if (!chatCommand) {
      return {
        success: false,
        output: `Chat command '//${parsed.command}' not found. Type //help for available commands.`,
        error: 'Command not found',
      };
    }

    if (chatCommand.requiresAuth && !context.userId) {
      return {
        success: false,
        output: 'You must be logged in to use this command',
        error: 'Not authenticated',
      };
    }

    // Track command usage for autocomplete
    if (context.userId) {
      try {
        const CommandUsageService = (await import('./CommandUsageService')).default;
        CommandUsageService.trackCommand(context.userId, parsed.command, context.chatId);
      } catch (error) {
        // Non-critical - don't fail command execution
        console.error('Failed to track command usage:', error);
      }
    }

    try {
      return await chatCommand.handler(parsed.args, context);
    } catch (error) {
      return {
        success: false,
        output: `Error executing command: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get top commands for autocomplete
   */
  public async getTopCommands(userId: string, chatId?: string, limit: number = 3): Promise<string[]> {
    try {
      const CommandUsageService = (await import('./CommandUsageService')).default;
      return CommandUsageService.getTopCommands(userId, chatId, limit);
    } catch (error) {
      console.error('Failed to get top commands:', error);
      return [];
    }
  }

  /**
   * Get all registered commands
   */
  public getAllCommands(): ChatCommand[] {
    return Array.from(this.commands.values());
  }

  /**
   * Get command by name
   */
  public getCommand(commandName: string): ChatCommand | null {
    return this.commands.get(commandName.toLowerCase()) || null;
  }
}

export default ChatCommandService.getInstance();

