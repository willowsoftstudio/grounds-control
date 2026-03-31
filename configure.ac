AC_PREREQ([2.69])
AC_INIT([grounds-control], [0.0.1])

# Check for Node.js
AC_PATH_PROG([NODE], [node])
if test -z "$NODE"; then
  AC_MSG_ERROR([node not found in PATH. Please install Node.js.])
fi

# Check for npm
AC_PATH_PROG([NPM], [npm])
if test -z "$NPM"; then
  AC_MSG_ERROR([npm not found in PATH. Please install npm.])
fi

AC_CONFIG_FILES([Makefile])
AC_OUTPUT
