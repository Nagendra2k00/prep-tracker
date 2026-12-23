"use client";
export default function Error({ reset }) {
  return <><h1>This page didn't load</h1><p>The server had a problem.</p>
    <button className="btn main" onClick={reset}>Try again</button></>;
}
