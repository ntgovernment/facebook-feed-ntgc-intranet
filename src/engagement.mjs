export function getEngagementCounts(post) {
  if (!post || typeof post !== "object") {
    return {};
  }

  return {
    reactions:
      post.reactions?.summary?.total_count ?? post.engagement?.likes,
    comments:
      post.comments?.summary?.total_count ?? post.engagement?.comments,
    shares: post.shares?.count ?? post.engagement?.shares,
  };
}
