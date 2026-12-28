import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { Employee, Comment, Attachment } from '../../calibration.models';

/**
 * 🚩 SDS Gaps covered by this component:
 *  #3 — panel width 700px (SDS default 480px)
 *  #4 — threaded replies (no public SDS spec)
 *  #5 — attachment chip (no SDS chip variant)
 *  #6 — @mention styling (no SDS mention token)
 */
@Component({
  selector: 'app-comment-panel',
  templateUrl: './comment-panel.component.html',
  styleUrls: ['./comment-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommentPanelComponent {
  @Input() employee!: Employee;
  @Input() comments: Comment[] = [];

  @Output() close                = new EventEmitter<void>();
  @Output() commentSubmit        = new EventEmitter<{ text: string; attachments: Attachment[] }>();
  @Output() replySubmit          = new EventEmitter<{ parentId: string; text: string; attachments: Attachment[] }>();

  newComment = '';
  pendingAttachments: Attachment[] = [];

  pendingReplyAttachments: Record<string, Attachment[]> = {};
  replyTexts: Record<string, string> = {};
  replyOpenFor: string | null = null;

  trackCommentById = (_: number, c: Comment) => c.id;

  // — Mention rendering (🚩 SDS Gap #6) —
  renderMention(text: string): string {
    return text.replace(/@([A-Za-z][A-Za-z0-9]+)/g, '<a class="mention">@$1</a>');
  }

  onFiles(event: Event, target: 'top' | 'reply', commentId?: string): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    const next: Attachment[] = Array.from(input.files).map(f => {
      const dot = f.name.lastIndexOf('.');
      return { name: dot > 0 ? f.name.substring(0, dot) : f.name, ext: dot > 0 ? f.name.substring(dot) : '' };
    });
    if (target === 'top') {
      this.pendingAttachments = [...this.pendingAttachments, ...next];
    } else if (commentId) {
      this.pendingReplyAttachments[commentId] = [...(this.pendingReplyAttachments[commentId] ?? []), ...next];
    }
    input.value = '';
  }

  removeAttachment(index: number): void {
    this.pendingAttachments = this.pendingAttachments.filter((_, i) => i !== index);
  }

  removeReplyAttachment(commentId: string, index: number): void {
    const list = this.pendingReplyAttachments[commentId] ?? [];
    this.pendingReplyAttachments[commentId] = list.filter((_, i) => i !== index);
  }

  submitComment(): void {
    const text = this.newComment.trim();
    if (!text && this.pendingAttachments.length === 0) return;
    this.commentSubmit.emit({ text, attachments: [...this.pendingAttachments] });
    this.newComment = '';
    this.pendingAttachments = [];
  }

  toggleReply(commentId: string): void {
    this.replyOpenFor = this.replyOpenFor === commentId ? null : commentId;
  }

  submitReply(parentId: string): void {
    const text = (this.replyTexts[parentId] ?? '').trim();
    const atts = this.pendingReplyAttachments[parentId] ?? [];
    if (!text && atts.length === 0) return;
    this.replySubmit.emit({ parentId, text, attachments: atts });
    this.replyTexts[parentId] = '';
    this.pendingReplyAttachments[parentId] = [];
    this.replyOpenFor = null;
  }
}
