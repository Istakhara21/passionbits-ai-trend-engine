import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const blogData = await req.json();
    
    let markdown = `# ${blogData.blog_title}\n\n`;
    markdown += `**By ${blogData.author} / ${blogData.date}**\n\n---\n\n`;
    markdown += `${blogData.intro}\n\n`;
    
    blogData.trends.forEach((trend: any, idx: number) => {
      markdown += `## Trend ${idx + 1}: ${trend.name}\n\n`;
      markdown += `*Views: ${trend.views.toLocaleString()} | Subs: ${trend.subs.toLocaleString()} | Ratio: ${trend.ratio}x*\n\n`;
      markdown += `${trend.description}\n\n`;
      markdown += `[![Watch Video](${trend.thumbnail})](${trend.url})\n\n`;
      markdown += `**How to hop on it:** ${trend.how_to_hop_on}\n\n`;
      markdown += `**Best for:** ${trend.best_for}\n\n`;
      markdown += `---\n\n`;
    });

    markdown += `## Conclusion\n\n`;
    markdown += `*${blogData.conclusion}*\n\n`;

    const slug = blogData.blog_title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60);
    const fileName = `app/blog/${slug}-${Date.now()}.md`;
    const content = Buffer.from(markdown).toString('base64');
    
    const githubUrl = `https://api.github.com/repos/${process.env.GITHUB_REPO_OWNER}/${process.env.GITHUB_REPO_NAME}/contents/${fileName}`;
    
    const ghRes = await fetch(githubUrl, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `Auto-publish: ${blogData.blog_title}`,
        content: content,
      })
    });

    if (!ghRes.ok) {
      const ghError = await ghRes.json();
      console.error('GitHub API Error:', ghError);
      throw new Error('Failed to push to GitHub');
    }

    return NextResponse.json({ 
      success: true, 
      url: `https://github.com/${process.env.GITHUB_REPO_OWNER}/${process.env.GITHUB_REPO_NAME}/tree/main/app/blog/${fileName.split('/').pop()}`
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Publishing failed" }, { status: 500 });
  }
}