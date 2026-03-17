import { useState, useEffect, useRef, useCallback } from "react";
import {
	MoreVertical,
	Check,
	X,
	Trash2,
	FolderX,
	FolderEdit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

interface Post {
	id: string;
	title: string | null;
	author: string | null;
	feedTitle: string | null;
	publishedDate: string | null;
	link: string | null;
	feedId: string | null;
	content: string | null;
}

interface PostsListProps {
	posts: Post[];
	selectedPostId: string | null;
	onPostSelect: (postId: string) => void;
	searchQuery: string;
	onSearchChange: (query: string) => void;
	feedTitle?: string;
	isPostRead: (postId: string) => boolean;
	onMarkAllAsRead: () => void;
	onMarkAllAsUnread: () => void;
	onMarkPostAsRead?: (postId: string) => void;
	onDeleteFeed?: () => void;
	onDeleteCategory?: () => void;
	onChangeCategory?: () => void;
	selectedFeedId?: string | null;
	selectedFeedCategory?: string | null;
	className?: string;
}

const MARK_READ_ON_SCROLL_KEY = "alcove_markReadOnScroll";

export function PostsList({
	posts,
	selectedPostId,
	onPostSelect,
	searchQuery,
	onSearchChange,
	feedTitle = "All Posts",
	isPostRead,
	onMarkAllAsRead,
	onMarkAllAsUnread,
	onMarkPostAsRead,
	onDeleteFeed,
	onDeleteCategory,
	onChangeCategory,
	selectedFeedId,
	selectedFeedCategory,
	className = "",
}: PostsListProps) {
	const [markReadOnScroll, setMarkReadOnScroll] = useState(() => {
		return localStorage.getItem(MARK_READ_ON_SCROLL_KEY) === "true";
	});
	const scrollContainerRef = useRef<HTMLDivElement>(null);
	const postRefsMap = useRef<Map<string, HTMLButtonElement>>(new Map());

	const handleToggleMarkReadOnScroll = useCallback((checked: boolean) => {
		setMarkReadOnScroll(checked);
		localStorage.setItem(MARK_READ_ON_SCROLL_KEY, String(checked));
	}, []);

	// IntersectionObserver to mark posts as read when scrolled past
	useEffect(() => {
		if (!markReadOnScroll || !onMarkPostAsRead || !scrollContainerRef.current)
			return;

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					// Only mark as read when the post exits the top of the scroll container
					if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
						const postId = (entry.target as HTMLElement).dataset.postId;
						if (postId) {
							onMarkPostAsRead(postId);
						}
					}
				}
			},
			{
				root: scrollContainerRef.current,
				threshold: 0,
			},
		);

		// Observe all current post elements
		for (const el of postRefsMap.current.values()) {
			observer.observe(el);
		}

		return () => observer.disconnect();
	}, [markReadOnScroll, onMarkPostAsRead, posts]);

	const setPostRef = useCallback(
		(postId: string) => (el: HTMLButtonElement | null) => {
			if (el) {
				postRefsMap.current.set(postId, el);
			} else {
				postRefsMap.current.delete(postId);
			}
		},
		[],
	);

	return (
		<div className={`flex h-screen flex-col border-r ${className}`}>
			<div className="gap-2 border-b p-3 flex flex-col">
				<div className="flex w-full items-center justify-between gap-2">
					<div className="text-foreground text-sm font-semibold truncate">
						{feedTitle}
					</div>
					<div className="flex items-center gap-1">
						<span className="text-muted-foreground text-xs whitespace-nowrap">
							{posts.length}
						</span>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="ghost" size="sm" className="h-6 w-6 p-0">
									<MoreVertical className="h-4 w-4" />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuItem onClick={onMarkAllAsRead}>
									<Check className="h-4 w-4 mr-2" />
									Mark all as read
								</DropdownMenuItem>
								<DropdownMenuItem onClick={onMarkAllAsUnread}>
									<X className="h-4 w-4 mr-2" />
									Mark all as unread
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<div
									className="flex items-center justify-between px-2 py-1.5 text-sm"
									onClick={(e) => e.preventDefault()}
								>
									<span>Mark read on scroll</span>
									<Switch
										checked={markReadOnScroll}
										onCheckedChange={handleToggleMarkReadOnScroll}
									/>
								</div>
								{selectedFeedId &&
									selectedFeedId !== "unread" &&
									onChangeCategory && (
										<>
											<DropdownMenuSeparator />
											<DropdownMenuItem onClick={onChangeCategory}>
												<FolderEdit className="h-4 w-4 mr-2" />
												Change category
											</DropdownMenuItem>
										</>
									)}
								{selectedFeedId &&
									selectedFeedId !== "unread" &&
									onDeleteFeed && (
										<DropdownMenuItem
											onClick={onDeleteFeed}
											className="text-destructive focus:text-destructive"
										>
											<Trash2 className="h-4 w-4 mr-2" />
											Delete feed
										</DropdownMenuItem>
									)}
								{selectedFeedCategory && onDeleteCategory && (
									<DropdownMenuItem
										onClick={onDeleteCategory}
										className="text-destructive focus:text-destructive"
									>
										<FolderX className="h-4 w-4 mr-2" />
										Delete category
									</DropdownMenuItem>
								)}
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>
				<Input
					placeholder="Search..."
					value={searchQuery}
					onChange={(e) => onSearchChange(e.target.value)}
					className="h-8"
				/>
			</div>
			<div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
				{posts.length === 0 ? (
					<div className="p-4 text-center text-sm text-muted-foreground">
						No posts found
					</div>
				) : (
					posts.map((post) => {
						const isRead = isPostRead(post.id);
						return (
							<button
								type="button"
								key={post.id}
								ref={setPostRef(post.id)}
								data-post-id={post.id}
								onClick={() => onPostSelect(post.id)}
								className={`hover:bg-sidebar-accent flex items-start gap-2 border-b px-3 py-3 text-sm text-left w-full last:border-b-0 transition-colors ${
									selectedPostId === post.id ? "bg-sidebar-accent" : ""
								}`}
							>
								{/* Unread indicator */}
								<div className="flex-shrink-0 pt-1">
									{!isRead && (
										<div className="size-2 rounded-full bg-primary" />
									)}
								</div>
								{/* Post content */}
								<div className="flex flex-col gap-1.5 flex-1 min-w-0">
									<span className="font-medium line-clamp-2 leading-snug">
										{post.title}
									</span>
									<div className="flex items-center justify-between">
										{(post.feedTitle || post.author) && (
											<span className="text-muted-foreground truncate text-xs">
												{post.feedTitle || post.author}
											</span>
										)}
										{post.publishedDate && (
											<span className="text-muted-foreground text-xs">
												{new Date(post.publishedDate).toLocaleDateString()}
											</span>
										)}
									</div>
								</div>
							</button>
						);
					})
				)}
			</div>
		</div>
	);
}
