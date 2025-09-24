import { User, ChatGroup, ChatPermissions, UserRole } from '../types/chat';

export class RoleService {
  /**
   * Get the current user's role
   */
  static getCurrentUserRole(): UserRole {
    // In a real app, this would come from authentication context
    // For now, we'll simulate based on a stored value or default to 'user'
    const storedRole = localStorage?.getItem('userRole') || 'user';
    return storedRole as UserRole;
  }

  /**
   * Set the current user's role (for testing/admin purposes)
   */
  static setCurrentUserRole(role: UserRole): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('userRole', role);
    }
  }

  /**
   * Check if user is core-co
   */
  static isCoreCo(user: User): boolean {
    return user.role === 'core-co';
  }

  /**
   * Check if user is the creator (top core-co) of a group/announcement
   */
  static isCreator(userId: string, group: ChatGroup): boolean {
    return group.createdBy === userId;
  }

  /**
   * Check if user is a core-co member of a group/announcement
   */
  static isCoreCoMember(userId: string, group: ChatGroup): boolean {
    return group.coreCoIds?.includes(userId) || false;
  }

  /**
   * Get user's permissions for a specific group/announcement
   */
  static getPermissions(userId: string, group: ChatGroup): ChatPermissions {
    const isCreator = this.isCreator(userId, group);
    const isCoreCoMember = this.isCoreCoMember(userId, group);
    const isCoreCo = this.isCoreCo({ id: userId, role: this.getCurrentUserRole() } as User);

    return {
      canPost: isCoreCo && (group.isAnnouncement ? isCoreCoMember : true),
      canEdit: isCreator || (isCoreCoMember && !group.isAnnouncement),
      canDelete: isCreator,
      canManageMembers: isCreator || isCoreCoMember,
      canAssignCoreCo: isCreator && group.isAnnouncement,
    };
  }

  /**
   * Check if user can assign up to 2 other core-co members
   */
  static canAssignCoreCo(userId: string, group: ChatGroup): boolean {
    if (!this.isCreator(userId, group) || !group.isAnnouncement) {
      return false;
    }
    
    // Creator + up to 2 other core-co members = max 3 total
    return (group.coreCoIds?.length || 0) < 3;
  }

  /**
   * Add a core-co member to a group/announcement
   */
  static addCoreCoMember(group: ChatGroup, userId: string): ChatGroup {
    if (!this.canAssignCoreCo(group.createdBy, group)) {
      throw new Error('Cannot add more core-co members. Maximum of 2 additional core-co members allowed.');
    }

    const updatedCoreCoIds = [...(group.coreCoIds || []), userId];
    
    return {
      ...group,
      coreCoIds: updatedCoreCoIds,
    };
  }

  /**
   * Remove a core-co member from a group/announcement (only creator can do this)
   */
  static removeCoreCoMember(group: ChatGroup, userId: string, requestingUserId: string): ChatGroup {
    if (!this.isCreator(requestingUserId, group)) {
      throw new Error('Only the creator can remove core-co members.');
    }

    if (userId === group.createdBy) {
      throw new Error('Cannot remove the creator from the group.');
    }

    const updatedCoreCoIds = (group.coreCoIds || []).filter(id => id !== userId);
    
    return {
      ...group,
      coreCoIds: updatedCoreCoIds,
    };
  }

  /**
   * Get the display name for a user's role in a specific group
   */
  static getRoleDisplayName(userId: string, group: ChatGroup): string {
    if (this.isCreator(userId, group)) {
      return 'core-contributor'; // Creator is displayed as "core-contributor"
    }
    
    if (this.isCoreCoMember(userId, group)) {
      return 'core-co';
    }
    
    return 'user';
  }

  /**
   * Check if user can react to messages
   */
  static canReactToMessages(userId: string, group: ChatGroup): boolean {
    // Anyone can react to announcement messages
    if (group.isAnnouncement) {
      return true;
    }
    
    // For groups, only members can react
    return group.members?.some(member => member.id === userId) || false;
  }

  /**
   * Check if user can send messages
   */
  static canSendMessages(userId: string, group: ChatGroup): boolean {
    const permissions = this.getPermissions(userId, group);
    return permissions.canPost;
  }

  /**
   * Check if user can edit group/announcement details
   */
  static canEditGroup(userId: string, group: ChatGroup): boolean {
    const permissions = this.getPermissions(userId, group);
    return permissions.canEdit;
  }

  /**
   * Check if user can delete group/announcement
   */
  static canDeleteGroup(userId: string, group: ChatGroup): boolean {
    const permissions = this.getPermissions(userId, group);
    return permissions.canDelete;
  }
}
