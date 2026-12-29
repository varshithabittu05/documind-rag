# React Frontend Engineering

React applications manage state at several levels: local component state, shared client state with libraries such as Redux, and server state fetched from APIs. Keeping server state separate from UI state avoids stale copies of backend data.

Performance problems include unnecessary re-renders, large bundles and memory leaks from uncleared timers or event listeners. React DevTools Profiler identifies components that render too often. Code splitting with lazy loading reduces initial bundle size.

A backend-for-frontend layer aggregates data from multiple microservices into one response shaped for a specific screen, reducing round trips and hiding internal service boundaries from the browser.
