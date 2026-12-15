import { useContext, useEffect, useState } from 'react';
import { AuthContext, ConfigContext } from '../lib/context';
import { READ_ONLY } from '../lib/readonly';
import { Trans, useGiscusTranslation } from '../lib/i18n';
import { emitData } from '../lib/messages';
import { CommentOrder, IMetadataMessage } from '../lib/types/giscus';
import { useFrontBackDiscussion } from '../services/giscus/discussions';
import Comment from './Comment';
import CommentBox from './CommentBox';
import CommentOnGitHubButton from './CommentOnGitHubButton';
import ReactButtons from './ReactButtons';

interface IGiscusProps {
  onDiscussionCreateRequest?: () => Promise<string>;
  onError?: (message: string) => void;
}

export default function Giscus({ onDiscussionCreateRequest, onError }: IGiscusProps) {
  const { token, origin } = useContext(AuthContext);
  const { t } = useGiscusTranslation();
  const {
    repo,
    term,
    number,
    category,
    strict,
    reactionsEnabled,
    emitMetadata,
    inputPosition,
    defaultCommentOrder,
  } = useContext(ConfigContext);
  const [orderBy, setOrderBy] = useState<CommentOrder>(defaultCommentOrder);
  const query = { repo, term, category, number, strict };

  const { addNewComment, updateReactions, increaseSize, backMutators, frontMutators, ...data } =
    useFrontBackDiscussion(query, token, orderBy);

  useEffect(() => {
    // In read-only mode a missing discussion is an expected state, not an error:
    // don't report it, so that client.js doesn't log a warning on the host page.
    if (READ_ONLY && data.isNotFound) return;
    if (data.error && onError) {
      onError(data.error?.message);
    }
  }, [data.error, data.isNotFound, onError]);

  useEffect(() => {
    if (!emitMetadata || !data.discussion.id) return;
    const message: IMetadataMessage = {
      discussion: data.discussion,
      viewer: data.viewer,
    };
    emitData(message, origin);
  }, [data.discussion, data.viewer, emitMetadata, origin]);

  useEffect(() => {
    import('../lib/vendor/math-renderer-element');
  }, []);

  const handleDiscussionCreateRequest = async () => {
    const id = await onDiscussionCreateRequest();
    // Force revalidate
    frontMutators.mutate();
    backMutators.mutate();
    return id;
  };

  const mainCommentBox = READ_ONLY ? (
    <CommentOnGitHubButton url={data.discussion.url} />
  ) : (
    <CommentBox
      discussionId={data.discussion.id}
      context={repo}
      onSubmit={addNewComment}
      onDiscussionCreateRequest={handleDiscussionCreateRequest}
    />
  );

  const shouldCreateDiscussion = data.isNotFound && !number;
  const shouldShowBranding = !!data.discussion.url;

  const shouldShowReplyCount =
    !data.error && !data.isNotFound && !data.isLoading && data.totalReplyCount > 0;

  // In read-only mode the "comment box" is a link to the discussion on GitHub,
  // so it is only shown when the discussion exists and accepts comments.
  const shouldShowCommentBox = READ_ONLY
    ? !data.isLoading && !data.isLocked && !!data.discussion.url
    : (data.isRateLimited && !token) ||
      (!data.isLoading && !data.isLocked && (!data.error || (data.isNotFound && !number)));

  if (data.isLoading) {
    return (
      <div className="gsc-loading">
        <div className="gsc-loading-image" />
        <span className="gsc-loading-text color-fg-muted">{t('loadingComments')}</span>
      </div>
    );
  }

  // In read-only mode there is nothing to show or do when the discussion doesn't
  // exist. The 1px placeholder is needed because client.js ignores a resize to 0,
  // which would leave the iframe at the height of the loading indicator.
  if (READ_ONLY && data.isNotFound) {
    return <div className="gsc-not-found" style={{ height: 1 }} />;
  }

  return (
    <div className="color-text-primary gsc-main">
      {reactionsEnabled && !data.isLoading && (shouldCreateDiscussion || !data.error) ? (
        <div className="gsc-reactions">
          <h4 className="gsc-reactions-count">
            {shouldCreateDiscussion && !data.reactionCount ? (
              t('reactions', { count: 0 })
            ) : (
              <a
                href={data.discussion.url}
                target="_blank"
                rel="noreferrer noopener nofollow"
                className="color-text-primary"
              >
                {t('reactions', { count: data.reactionCount || 0 })}
              </a>
            )}
          </h4>
          <div className="flex flex-auto items-center justify-center gap-2 text-sm mt-2">
            <ReactButtons
              subjectId={data.discussion.id}
              reactionGroups={data.discussion.reactions}
              onReact={updateReactions}
              onDiscussionCreateRequest={handleDiscussionCreateRequest}
            />
          </div>
        </div>
      ) : null}

      <div className="gsc-comments">
        <div className="gsc-header">
          <div className="gsc-left-header">
            <h4 className="gsc-comments-count">
              {shouldCreateDiscussion && !data.totalCommentCount ? (
                t('comments', { count: 0 })
              ) : data.error && !data.backData ? (
                t('genericError', { message: data.error?.message || '' })
              ) : (
                <a
                  href={data.discussion.url}
                  target="_blank"
                  rel="noreferrer noopener nofollow"
                  className="color-text-primary underline"
                >
                  {t('comments', { count: data.totalCommentCount })}
                </a>
              )}
            </h4>
            {shouldShowReplyCount ? (
              <>
                <h4 className="gsc-comments-count-separator">·</h4>
                <h4 className="gsc-replies-count">
                  {t('replies', {
                    count: data.totalReplyCount,
                    plus: data.numHidden > 0 ? '+' : '',
                  })}
                </h4>
              </>
            ) : null}
            {shouldShowBranding ? (
              <em className="color-text-secondary text-sm">
                <Trans
                  i18nKey="common:poweredBy"
                  components={{
                    a: (
                      <a
                        href="https://github.com/ychin/giscus-ro"
                        target="_blank"
                        rel="noreferrer noopener nofollow"
                        className="link-secondary"
                      />
                    ),
                  }}
                />
              </em>
            ) : null}
          </div>
          {data.totalCommentCount > 0 ? (
            <ul className="gsc-right-header BtnGroup">
              <li
                className={`BtnGroup-item ${orderBy === 'oldest' ? 'BtnGroup-item--selected' : ''}`}
                aria-current={orderBy === 'oldest'}
              >
                <button className="btn" onClick={() => setOrderBy('oldest')}>
                  {t('oldest')}
                </button>
              </li>
              <li
                className={`BtnGroup-item ${orderBy === 'newest' ? 'BtnGroup-item--selected' : ''}`}
                aria-current={orderBy === 'newest'}
              >
                <button className="btn" onClick={() => setOrderBy('newest')}>
                  {t('newest')}
                </button>
              </li>
            </ul>
          ) : null}
        </div>

        {shouldShowCommentBox && inputPosition === 'top' ? mainCommentBox : null}

        <div className={`gsc-timeline ${!data.totalCommentCount ? 'hidden' : ''}`}>
          {!data.isLoading
            ? data.frontComments.map((comment) => (
                <Comment
                  key={comment.id}
                  comment={comment}
                  replyBox={
                    token && !data.isLocked ? (
                      <CommentBox
                        discussionId={data.discussion.id}
                        context={repo}
                        onSubmit={frontMutators.addNewReply}
                        replyToId={comment.id}
                      />
                    ) : undefined
                  }
                  onCommentUpdate={frontMutators.updateComment}
                  onReplyUpdate={frontMutators.updateReply}
                />
              ))
            : null}

          {data.numHidden > 0 ? (
            <div className="pagination-loader-container gsc-pagination">
              <button
                className="gsc-pagination-button color-border-primary"
                onClick={increaseSize}
                disabled={data.isLoadingMore}
              >
                <span className="color-text-secondary">
                  {t('hiddenItems', { count: data.numHidden })}
                </span>
                <span className="color-text-link font-semibold">
                  {data.isLoadingMore ? t('loading') : t('loadMore')}…
                </span>
              </button>
            </div>
          ) : null}

          {!data.isLoading
            ? data.backComments.map((comment) => (
                <Comment
                  key={comment.id}
                  comment={comment}
                  replyBox={
                    token && !data.isLocked ? (
                      <CommentBox
                        discussionId={data.discussion.id}
                        context={repo}
                        onSubmit={backMutators.addNewReply}
                        replyToId={comment.id}
                      />
                    ) : undefined
                  }
                  onCommentUpdate={backMutators.updateComment}
                  onReplyUpdate={backMutators.updateReply}
                />
              ))
            : null}
        </div>

        {shouldShowCommentBox && inputPosition !== 'top' ? mainCommentBox : null}
      </div>
    </div>
  );
}
