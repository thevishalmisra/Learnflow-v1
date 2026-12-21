self.addEventListener("message", ({ data: { code, signature, tests } }) => {
  try {
    const name = signature.split("(")[0];
    const solve = new Function(`"use strict";\n${code}\nreturn ${name};`)();
    if (typeof solve !== "function") throw new Error(`Define the function ${name}.`);

    const results = tests.map(({ args, expected }) => {
      const input = JSON.stringify(args);
      try {
        const value = solve(...args);
        const output = JSON.stringify(value);
        return {
          input,
          expected: JSON.stringify(expected),
          output: output === undefined ? "undefined" : output.slice(0, 1500),
          passed: output === JSON.stringify(expected),
        };
      } catch (error) {
        return { input, expected: JSON.stringify(expected), output: String(error).slice(0, 1500), passed: false };
      }
    });
    self.postMessage({ results });
  } catch (error) {
    self.postMessage({ error: String(error).slice(0, 1500) });
  }
});
