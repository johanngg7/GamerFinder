import Link from "next/link";

function UserLink({ userId, username }) {
  const name = username ?? "Unknown player";
  if (!userId) return name;

  return <Link href={`/users/${userId}`} className="user-link">{name}</Link>;
}

export default UserLink;
