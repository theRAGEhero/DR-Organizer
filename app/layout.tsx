import './globals.css';

export const metadata = {
  title: 'DR Organizer',
  description: 'Create citizen assembly rounds and share QR access.'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
