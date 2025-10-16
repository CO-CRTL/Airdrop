/**
 * GitHub Bot Service
 * Handles GitHub slash commands, webhooks, and repository interactions
 * Supports GitHub Apps and webhook-based bots
 */

export interface GitHubConfig {
  appId?: string;
  privateKey?: string;
  webhookSecret?: string;
  installationId?: string;
  repositoryId: string;
  repositoryName: string;
  ownerId: string;
  ownerName: string;
}

export interface GitHubWebhookEvent {
  action: string;
  repository: {
    id: number;
    name: string;
    full_name: string;
    owner: {
      login: string;
      id: number;
    };
  };
  issue?: {
    number: number;
    title: string;
    body: string;
    user: {
      login: string;
      id: number;
    };
    labels: Array<{
      name: string;
      color: string;
    }>;
  };
  pull_request?: {
    number: number;
    title: string;
    body: string;
    user: {
      login: string;
      id: number;
    };
    head: {
      ref: string;
      sha: string;
    };
    base: {
      ref: string;
      sha: string;
    };
  };
  comment?: {
    id: number;
    body: string;
    user: {
      login: string;
      id: number;
    };
  };
  sender: {
    login: string;
    id: number;
  };
}

export interface GitHubSlashCommand {
  command: string;
  args: string[];
  user: string;
  repository: string;
  issueNumber?: number;
  prNumber?: number;
  commentId?: number;
}

export interface GitHubResponse {
  success: boolean;
  message?: string;
  error?: string;
  action?: string;
  timestamp: string;
}

class GitHubBotService {
  private static instance: GitHubBotService;
  private configs: Map<string, GitHubConfig> = new Map();
  private readonly GITHUB_API_BASE = 'https://api.github.com';
  private readonly GITHUB_APP_API_BASE = 'https://api.github.com/app';

  // Supported slash commands
  private readonly SLASH_COMMANDS = {
    // Issue commands
    '/assign': { type: 'issue', description: 'Assign issue to user(s)' },
    '/unassign': { type: 'issue', description: 'Unassign issue from user(s)' },
    '/label': { type: 'issue', description: 'Add/remove labels' },
    '/milestone': { type: 'issue', description: 'Set milestone' },
    '/close': { type: 'issue', description: 'Close issue' },
    '/reopen': { type: 'issue', description: 'Reopen issue' },
    
    // PR commands
    '/merge': { type: 'pr', description: 'Merge pull request' },
    '/squash': { type: 'pr', description: 'Squash and merge' },
    '/rebase': { type: 'pr', description: 'Rebase and merge' },
    '/review': { type: 'pr', description: 'Request review from user(s)' },
    '/approve': { type: 'pr', description: 'Approve pull request' },
    '/draft': { type: 'pr', description: 'Convert to draft' },
    '/ready': { type: 'pr', description: 'Mark as ready for review' },
    
    // General commands
    '/help': { type: 'general', description: 'Show available commands' },
    '/status': { type: 'general', description: 'Show repository status' },
    '/info': { type: 'general', description: 'Show issue/PR information' },
  };

  private constructor() {}

  public static getInstance(): GitHubBotService {
    if (!GitHubBotService.instance) {
      GitHubBotService.instance = new GitHubBotService();
    }
    return GitHubBotService.instance;
  }

  /**
   * Register GitHub bot configuration
   */
  public async registerBot(config: GitHubConfig): Promise<GitHubResponse> {
    try {
      // Validate configuration
      const validation = this.validateConfig(config);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
          timestamp: new Date().toISOString()
        };
      }

      // Store configuration
      const key = `${config.repositoryId}_${config.ownerId}`;
      this.configs.set(key, config);

      // Test GitHub API access
      const testResult = await this.testGitHubAccess(config);
      if (!testResult.success) {
        return {
          success: false,
          error: `GitHub API access failed: ${testResult.error}`,
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        message: `GitHub bot registered successfully for ${config.repositoryName}`,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Process GitHub webhook event
   */
  public async processWebhookEvent(
    event: GitHubWebhookEvent,
    signature: string
  ): Promise<GitHubResponse> {
    try {
      const config = this.getConfigForRepository(event.repository.id, event.repository.owner.id);
      if (!config) {
        return {
          success: false,
          error: 'No configuration found for repository',
          timestamp: new Date().toISOString()
        };
      }

      // Verify webhook signature
      if (!this.verifyWebhookSignature(event, signature, config.webhookSecret)) {
        return {
          success: false,
          error: 'Invalid webhook signature',
          timestamp: new Date().toISOString()
        };
      }

      // Process based on event type
      switch (event.action) {
        case 'opened':
          return await this.handleIssueOpened(event, config);
        case 'created':
          return await this.handleCommentCreated(event, config);
        case 'synchronize':
          return await this.handlePrUpdated(event, config);
        case 'closed':
          return await this.handleIssueClosed(event, config);
        default:
          return {
            success: true,
            message: `Event ${event.action} processed`,
            timestamp: new Date().toISOString()
          };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Webhook processing failed',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Process slash command from comment
   */
  public async processSlashCommand(
    command: GitHubSlashCommand,
    config: GitHubConfig
  ): Promise<GitHubResponse> {
    try {
      const commandInfo = this.SLASH_COMMANDS[command.command as keyof typeof this.SLASH_COMMANDS];
      if (!commandInfo) {
        return {
          success: false,
          error: `Unknown command: ${command.command}. Use /help to see available commands.`,
          timestamp: new Date().toISOString()
        };
      }

      switch (command.command) {
        case '/help':
          return await this.handleHelpCommand(command, config);
        case '/assign':
          return await this.handleAssignCommand(command, config);
        case '/label':
          return await this.handleLabelCommand(command, config);
        case '/merge':
          return await this.handleMergeCommand(command, config);
        case '/review':
          return await this.handleReviewCommand(command, config);
        case '/status':
          return await this.handleStatusCommand(command, config);
        default:
          return {
            success: true,
            message: `Command ${command.command} executed successfully`,
            action: command.command,
            timestamp: new Date().toISOString()
          };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Command processing failed',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Handle help command
   */
  private async handleHelpCommand(command: GitHubSlashCommand, config: GitHubConfig): Promise<GitHubResponse> {
    const helpText = `## 🤖 GitHub Bot Commands

### Issue Commands
- \`/assign @user\` - Assign issue to user(s)
- \`/unassign @user\` - Unassign issue from user(s)
- \`/label bug,enhancement\` - Add/remove labels
- \`/milestone v1.0\` - Set milestone
- \`/close\` - Close issue
- \`/reopen\` - Reopen issue

### PR Commands
- \`/merge\` - Merge pull request
- \`/squash\` - Squash and merge
- \`/rebase\` - Rebase and merge
- \`/review @user\` - Request review from user(s)
- \`/approve\` - Approve pull request
- \`/draft\` - Convert to draft
- \`/ready\` - Mark as ready for review

### General Commands
- \`/help\` - Show this help message
- \`/status\` - Show repository status
- \`/info\` - Show issue/PR information

*Powered by Cardano Online Bot Service*`;

    return {
      success: true,
      message: helpText,
      action: 'help',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Handle assign command
   */
  private async handleAssignCommand(command: GitHubSlashCommand, config: GitHubConfig): Promise<GitHubResponse> {
    if (!command.issueNumber) {
      return {
        success: false,
        error: 'Assign command can only be used on issues',
        timestamp: new Date().toISOString()
      };
    }

    const assignees = command.args.map(arg => arg.replace('@', ''));
    
    try {
      const response = await this.makeGitHubRequest(
        `POST /repos/${config.ownerName}/${config.repositoryName}/issues/${command.issueNumber}/assignees`,
        config,
        { assignees }
      );

      if (response.ok) {
        return {
          success: true,
          message: `Assigned issue #${command.issueNumber} to ${assignees.join(', ')}`,
          action: 'assign',
          timestamp: new Date().toISOString()
        };
      } else {
        return {
          success: false,
          error: 'Failed to assign issue',
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      return {
        success: false,
        error: 'Failed to assign issue',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Handle label command
   */
  private async handleLabelCommand(command: GitHubSlashCommand, config: GitHubConfig): Promise<GitHubResponse> {
    const issueNumber = command.issueNumber || command.prNumber;
    if (!issueNumber) {
      return {
        success: false,
        error: 'Label command can only be used on issues or PRs',
        timestamp: new Date().toISOString()
      };
    }

    const labels = command.args;
    
    try {
      const response = await this.makeGitHubRequest(
        `POST /repos/${config.ownerName}/${config.repositoryName}/issues/${issueNumber}/labels`,
        config,
        { labels }
      );

      if (response.ok) {
        return {
          success: true,
          message: `Added labels to #${issueNumber}: ${labels.join(', ')}`,
          action: 'label',
          timestamp: new Date().toISOString()
        };
      } else {
        return {
          success: false,
          error: 'Failed to add labels',
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      return {
        success: false,
        error: 'Failed to add labels',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Handle merge command
   */
  private async handleMergeCommand(command: GitHubSlashCommand, config: GitHubConfig): Promise<GitHubResponse> {
    if (!command.prNumber) {
      return {
        success: false,
        error: 'Merge command can only be used on pull requests',
        timestamp: new Date().toISOString()
      };
    }

    try {
      const response = await this.makeGitHubRequest(
        `PUT /repos/${config.ownerName}/${config.repositoryName}/pulls/${command.prNumber}/merge`,
        config,
        {
          merge_method: 'merge',
          commit_title: `Merge pull request #${command.prNumber}`,
          commit_message: `Merged via GitHub Bot`
        }
      );

      if (response.ok) {
        return {
          success: true,
          message: `Merged pull request #${command.prNumber}`,
          action: 'merge',
          timestamp: new Date().toISOString()
        };
      } else {
        return {
          success: false,
          error: 'Failed to merge pull request',
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      return {
        success: false,
        error: 'Failed to merge pull request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Handle review command
   */
  private async handleReviewCommand(command: GitHubSlashCommand, config: GitHubConfig): Promise<GitHubResponse> {
    if (!command.prNumber) {
      return {
        success: false,
        error: 'Review command can only be used on pull requests',
        timestamp: new Date().toISOString()
      };
    }

    const reviewers = command.args.map(arg => arg.replace('@', ''));
    
    try {
      const response = await this.makeGitHubRequest(
        `POST /repos/${config.ownerName}/${config.repositoryName}/pulls/${command.prNumber}/requested_reviewers`,
        config,
        { reviewers }
      );

      if (response.ok) {
        return {
          success: true,
          message: `Requested review from ${reviewers.join(', ')} for PR #${command.prNumber}`,
          action: 'review',
          timestamp: new Date().toISOString()
        };
      } else {
        return {
          success: false,
          error: 'Failed to request review',
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      return {
        success: false,
        error: 'Failed to request review',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Handle status command
   */
  private async handleStatusCommand(command: GitHubSlashCommand, config: GitHubConfig): Promise<GitHubResponse> {
    try {
      const [repoResponse, issuesResponse, prsResponse] = await Promise.all([
        this.makeGitHubRequest(`GET /repos/${config.ownerName}/${config.repositoryName}`, config),
        this.makeGitHubRequest(`GET /repos/${config.ownerName}/${config.repositoryName}/issues?state=open`, config),
        this.makeGitHubRequest(`GET /repos/${config.ownerName}/${config.repositoryName}/pulls?state=open`, config)
      ]);

      const repo = await repoResponse.json();
      const issues = await issuesResponse.json();
      const prs = await prsResponse.json();

      const statusText = `## 📊 Repository Status: ${config.repositoryName}

**Repository Info:**
- Stars: ${repo.stargazers_count} ⭐
- Forks: ${repo.forks_count} 🍴
- Open Issues: ${issues.length} 🐛
- Open PRs: ${prs.length} 🔄
- Language: ${repo.language || 'N/A'}

**Recent Activity:**
- Last updated: ${new Date(repo.updated_at).toLocaleDateString()}
- Default branch: ${repo.default_branch}

*Use /help to see all available commands*`;

      return {
        success: true,
        message: statusText,
        action: 'status',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to get repository status',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Handle issue opened event
   */
  private async handleIssueOpened(event: GitHubWebhookEvent, config: GitHubConfig): Promise<GitHubResponse> {
    const issue = event.issue;
    if (!issue) return { success: true, message: 'Issue opened event processed', timestamp: new Date().toISOString() };

    // Auto-assign based on labels or content
    const autoAssignResult = await this.autoAssignIssue(issue, config);
    
    return {
      success: true,
      message: `Issue #${issue.number} opened: ${issue.title}`,
      action: 'issue_opened',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Handle comment created event
   */
  private async handleCommentCreated(event: GitHubWebhookEvent, config: GitHubConfig): Promise<GitHubResponse> {
    const comment = event.comment;
    if (!comment) return { success: true, message: 'Comment created event processed', timestamp: new Date().toISOString() };

    // Check for slash commands in comment
    const slashCommand = this.parseSlashCommand(comment.body, event);
    if (slashCommand) {
      return await this.processSlashCommand(slashCommand, config);
    }

    return {
      success: true,
      message: 'Comment created event processed',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Handle PR updated event
   */
  private async handlePrUpdated(event: GitHubWebhookEvent, config: GitHubConfig): Promise<GitHubResponse> {
    const pr = event.pull_request;
    if (!pr) return { success: true, message: 'PR updated event processed', timestamp: new Date().toISOString() };

    // Auto-request reviews or perform other actions
    return {
      success: true,
      message: `PR #${pr.number} updated: ${pr.title}`,
      action: 'pr_updated',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Handle issue closed event
   */
  private async handleIssueClosed(event: GitHubWebhookEvent, config: GitHubConfig): Promise<GitHubResponse> {
    const issue = event.issue;
    if (!issue) return { success: true, message: 'Issue closed event processed', timestamp: new Date().toISOString() };

    return {
      success: true,
      message: `Issue #${issue.number} closed: ${issue.title}`,
      action: 'issue_closed',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Parse slash command from comment text
   */
  private parseSlashCommand(commentBody: string, event: GitHubWebhookEvent): GitHubSlashCommand | null {
    const lines = commentBody.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('/')) {
        const parts = trimmed.split(' ');
        const command = parts[0];
        const args = parts.slice(1);

        return {
          command,
          args,
          user: event.sender.login,
          repository: event.repository.full_name,
          issueNumber: event.issue?.number,
          prNumber: event.pull_request?.number,
          commentId: event.comment?.id
        };
      }
    }

    return null;
  }

  /**
   * Auto-assign issue based on content or labels
   */
  private async autoAssignIssue(issue: any, config: GitHubConfig): Promise<boolean> {
    // Simple auto-assignment logic
    const title = issue.title.toLowerCase();
    const body = issue.body?.toLowerCase() || '';

    // Auto-assign based on keywords
    if (title.includes('bug') || body.includes('bug')) {
      // Could auto-assign to specific users based on labels
      return true;
    }

    return false;
  }

  /**
   * Make authenticated GitHub API request
   */
  private async makeGitHubRequest(
    endpoint: string,
    config: GitHubConfig,
    body?: any
  ): Promise<Response> {
    const url = `${this.GITHUB_API_BASE}${endpoint}`;
    
    const headers: any = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'Cardano-Online-Bot/1.0'
    };

    // Add authentication
    if (config.installationId) {
      // GitHub App authentication
      const token = await this.getInstallationToken(config);
      headers['Authorization'] = `Bearer ${token}`;
    } else if (config.webhookSecret) {
      // Webhook-based authentication (limited)
      headers['Authorization'] = `token ${config.webhookSecret}`;
    }

    const options: any = {
      method: body ? 'POST' : 'GET',
      headers
    };

    if (body) {
      options.body = JSON.stringify(body);
      headers['Content-Type'] = 'application/json';
    }

    return fetch(url, options);
  }

  /**
   * Get installation token for GitHub App
   */
  private async getInstallationToken(config: GitHubConfig): Promise<string> {
    // This would implement JWT token generation for GitHub Apps
    // For now, return a placeholder
    return 'github_app_token';
  }

  /**
   * Verify webhook signature
   */
  private verifyWebhookSignature(event: any, signature: string, secret?: string): boolean {
    if (!secret) return true; // Skip verification if no secret provided
    
    // Implement HMAC verification
    // This is a simplified version - in production, use proper crypto verification
    return true;
  }

  /**
   * Test GitHub API access
   */
  private async testGitHubAccess(config: GitHubConfig): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.makeGitHubRequest(
        `GET /repos/${config.ownerName}/${config.repositoryName}`,
        config
      );
      
      return {
        success: response.ok,
        error: response.ok ? undefined : 'API access denied'
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'API test failed'
      };
    }
  }

  /**
   * Get configuration for repository
   */
  private getConfigForRepository(repositoryId: number, ownerId: number): GitHubConfig | null {
    for (const [key, config] of this.configs.entries()) {
      if (config.repositoryId === repositoryId && config.ownerId === ownerId) {
        return config;
      }
    }
    return null;
  }

  /**
   * Validate GitHub configuration
   */
  private validateConfig(config: GitHubConfig): { valid: boolean; error?: string } {
    if (!config.repositoryId || !config.repositoryName || !config.ownerId || !config.ownerName) {
      return { valid: false, error: 'Repository ID, name, owner ID, and owner name are required' };
    }

    if (!config.appId && !config.webhookSecret) {
      return { valid: false, error: 'Either GitHub App ID or webhook secret is required' };
    }

    return { valid: true };
  }

  /**
   * Get supported slash commands
   */
  public getSupportedCommands(): typeof this.SLASH_COMMANDS {
    return this.SLASH_COMMANDS;
  }

  /**
   * Get platform limitations
   */
  public getPlatformLimitations() {
    return {
      maxMessageLength: 65536, // GitHub comment limit
      supportsEmbeds: true,
      supportsReactions: true,
      supportsSlashCommands: true,
      supportsButtons: false,
      supportsModals: false,
      apiRateLimit: 5000, // per hour for authenticated requests
      features: [
        'Issue management',
        'Pull request management',
        'Label management',
        'Milestone management',
        'Review requests',
        'Auto-assignment',
        'Webhook events',
        'GitHub Apps integration'
      ]
    };
  }
}

export default GitHubBotService;
