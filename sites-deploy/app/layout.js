import './site.css';

export const metadata = {
  title: 'Orbital Robot DH Explorer',
  description: 'An original interactive 3D Denavit–Hartenberg kinematics explorer.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
