const badgeBase = 'https://hubspot-credentials-na1.s3.amazonaws.com/prod/badges/user/';
const verificationBase = 'https://app-na2.hubspot.com/academy/achievements/';

const certificationGroups = [
  {
    title: 'Lập trình & Công nghệ',
    credentials: [
      {
        title: 'Crash Course on Python',
        imageUrl: '/about/crash-course-on-python.jpg',
        imageAlt: 'Chứng chỉ Crash Course on Python do Google cấp qua Coursera cho Tan Thanh Ngo',
        imageWidth: 792,
        imageHeight: 612,
        verificationUrl: 'https://coursera.org/verify/I5RZ47X5SYQ2',
        verificationProvider: 'Coursera',
        issuer: 'Google · Coursera · 08/12/2026',
      },
    ],
  },
  {
    title: 'Digital Marketing & Sales',
    credentials: [
      {
        title: 'Social Media Marketing II',
        badge: '665a3ae5e3da4bd7b9e38d19a8b47c1d',
        verification: 'chtrx08w/en/1/tan-ngo/social-media-marketing-ii-certified',
      },
      {
        title: 'Content Marketing',
        badge: '884199d920794610a780542752017323',
        verification: 'v7rbrnz9/en/1/tan-ngo/content-marketing-certified',
      },
      {
        title: 'Social Media Marketing',
        badge: '0197f7b350474259a05042b0a06d8b38',
        verification: 'ymdn93x4/en/1/tan-ngo/social-media-certified',
      },
      {
        title: 'Sales Hub Software',
        badge: 'e457ad2cf4a8499d97bc7487432564be',
        verification: 'ddxfw7dt/en/1/tan-ngo/hubspot-sales-hub-software-certified',
      },
    ],
  },
];

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function createCard({ title, badge, verification, imageUrl, imageAlt, imageWidth = 666, imageHeight = 355, verificationUrl, verificationProvider = 'HubSpot Academy', issuer }) {
  const item = element('li');
  const image = element('img');
  image.src = imageUrl || badgeBase + badge + '.png';
  image.alt = imageAlt || 'Huy hiệu HubSpot Academy — ' + title;
  image.width = imageWidth;
  image.height = imageHeight;
  image.loading = 'lazy';

  const link = element('a', 'Xác thực ↗');
  link.href = verificationUrl || verificationBase + verification;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'Xác thực ' + title + ' trên ' + verificationProvider + ' (mở tab mới)');
  item.append(image, element('h4', title));
  if (issuer) item.append(element('p', issuer));
  item.append(link);
  return item;
}

function createSection(groups) {
  const section = element('section');
  section.className = 'about-certifications';
  section.setAttribute('aria-labelledby', 'about-certifications-title');
  const heading = element('h2', 'Chứng chỉ & Phát triển chuyên môn');
  heading.id = 'about-certifications-title';
  section.append(heading);

  for (const { title, credentials } of groups) {
    const list = element('ul');
    list.append(...credentials.map(createCard));
    section.append(element('h3', title), list);
  }
  return section;
}

const groups = certificationGroups.filter(({ credentials }) => credentials.length > 0);
const root = document.getElementById('root');

if (root && groups.length) {
  // The existing About bundle mounts the profile asynchronously.
  const insertSection = () => {
    const profile = root.querySelector('.about-page .creator-note');
    if (!profile) return false;
    profile.after(createSection(groups));
    return true;
  };

  if (!insertSection()) {
    const observer = new MutationObserver(() => {
      if (insertSection()) observer.disconnect();
    });
    observer.observe(root, { childList: true, subtree: true });
  }
}
