export const exampleCode = {
  python: `# Python Example
print("Hello, World!")

# Variables and basic operations
name = "Python"
version = 3.9
print(f"Welcome to {name} {version}!")

# Math operations
import math
result = 5 + 3
print(f"5 + 3 = {result}")
print(f"Square root of 16 = {math.sqrt(16)}")

# Lists and loops
fruits = ["apple", "banana", "orange"]
print("Fruits:", fruits)

for i, fruit in enumerate(fruits):
    print(f"{i+1}. {fruit}")

# Functions
def greet(person_name):
    return f"Hello, {person_name}!"

print(greet("User"))

# Dictionary
person = {
    "name": "Alice",
    "age": 25,
    "city": "New York"
}
print("Person:", person)`,

  java: `// Java Example
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        
        // Variables
        String name = "Java";
        int number = 42;
        System.out.println("Welcome to " + name + "!");
        System.out.println("Lucky number: " + number);
        
        // Array
        int[] numbers = {1, 2, 3, 4, 5};
        System.out.println("Array length: " + numbers.length);
        
        for (int i = 0; i < numbers.length; i++) {
            System.out.println("Number " + (i+1) + ": " + numbers[i]);
        }
        
        // Method call
        int sum = addNumbers(10, 20);
        System.out.println("10 + 20 = " + sum);
    }
    
    public static int addNumbers(int a, int b) {
        return a + b;
    }
}`,

  c: `#include <stdio.h>
#include <string.h>

int add(int a, int b);  // Function declaration (optional if defined above main)

int add(int a, int b) {
    return a + b;
}

int main() {
    printf("Hello, World!\\n");
    
    // Variables
    int number = 42;
    char name[] = "C Programming";
    
    printf("Number: %d\\n", number);
    printf("Language: %s\\n", name);
    
    // Array
    int numbers[] = {1, 2, 3, 4, 5};
    int size = sizeof(numbers) / sizeof(numbers[0]);
    
    printf("Array elements:\\n");
    for (int i = 0; i < size; i++) {
        printf("numbers[%d] = %d\\n", i, numbers[i]);
    }
    
    // Function call
    int sum = add(10, 20);
    printf("10 + 20 = %d\\n", sum);
    
    return 0;
}`,

  cpp: `// C++ Example
#include <iostream>
#include <vector>
#include <string>

using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    
    // Variables
    string name = "C++";
    int number = 42;
    
    cout << "Welcome to " << name << "!" << endl;
    cout << "Number: " << number << endl;
    
    // Vector
    vector<int> numbers = {1, 2, 3, 4, 5};
    cout << "Vector elements:" << endl;
    
    for (size_t i = 0; i < numbers.size(); i++) {
        cout << "numbers[" << i << "] = " << numbers[i] << endl;
    }
    
    // Range-based for loop (C++11)
    cout << "Using range-based for loop:" << endl;
    for (const auto& num : numbers) {
        cout << num << " ";
    }
    cout << endl;
    
    return 0;
}`,

  typescript: `// TypeScript Example

interface Person {
    name: string;
    age: number;
    city: string;
}

// Variables
const message: string = "Hello, World!";
const numbers: number[] = [1, 2, 3, 4, 5];

console.log(message);
console.log("Numbers:", numbers);

// Object
const person: Person = {
    name: "Alice",
    age: 30,
    city: "New York"
};

console.log("Person:", person);

// Function
function add(a: number, b: number): number {
    return a + b;
}

const result = add(5, 3);
console.log("5 + 3 =", result);

// Class
class Greeter {
    private greeting: string;

    constructor(message: string) {
        this.greeting = message;
    }
    greet(name: string): string {
        return \`\${this.greeting}, \${name}!\`;
    }
}

const greeter = new Greeter("Hello");
console.log(greeter.greet("TypeScript"));`,

  php: `<?php
// PHP Example
echo "Hello, World!\\n";

// Variables
$name = "PHP";
$version = 8.0;
echo "Welcome to $name $version!\\n";

// Array
$fruits = array("apple", "banana", "orange");
echo "Fruits: " . implode(", ", $fruits) . "\\n";

// Associative array
$person = array(
    "name" => "Alice",
    "age" => 25,
    "city" => "New York"
);

echo "Person: " . json_encode($person) . "\\n";

// Function
function add($a, $b) {
    return $a + $b;
}

$result = add(5, 3);
echo "5 + 3 = $result\\n";

// Loop
for ($i = 1; $i <= 5; $i++) {
    echo "Count: $i\\n";
}

// String manipulation
$text = "Hello World";
echo "Original: $text\\n";
echo "Uppercase: " . strtoupper($text) . "\\n";
echo "Length: " . strlen($text) . "\\n";
?>`,

  go: `// Go Example
package main

import (
    "fmt"
    "math"
)

func main() {
    fmt.Println("Hello, World!")
    
    // Variables
    name := "Go"
    version := 1.19
    fmt.Printf("Welcome to %s %.2f!\\n", name, version)
    
    // Slice
    numbers := []int{1, 2, 3, 4, 5}
    fmt.Println("Numbers:", numbers)
    
    // Loop
    for i, num := range numbers {
        fmt.Printf("numbers[%d] = %d\\n", i, num)
    }
    
    // Function call
    result := add(10, 20)
    fmt.Printf("10 + 20 = %d\\n", result)
    
    // Math
    sqrt := math.Sqrt(16)
    fmt.Printf("Square root of 16 = %.2f\\n", sqrt)
    
    // Struct
    type Person struct {
        Name string
        Age  int
    }
    
    person := Person{Name: "Alice", Age: 30}
    fmt.Printf("Person: %+v\\n", person)
}

func add(a, b int) int {
    return a + b
}`,

  rust: `// Rust Example
fn main() {
    println!("Hello, World!");
    
    // Variables
    let name = "Rust";
    let version = 1.70;
    println!("Welcome to {} {}!", name, version);
    
    // Vector
    let numbers = vec![1, 2, 3, 4, 5];
    println!("Numbers: {:?}", numbers);
    
    // Loop with enumerate
    for (i, num) in numbers.iter().enumerate() {
        println!("numbers[{}] = {}", i, num);
    }
    
    // Function call
    let result = add(10, 20);
    println!("10 + 20 = {}", result);
    
    // Struct
    struct Person {
        name: String,
        age: u32,
    }
    
    let person = Person {
        name: String::from("Alice"),
        age: 30,
    };
    
    println!("Person: {} is {} years old", person.name, person.age);
    
    // Pattern matching
    let number = 42;
    match number {
        1..=50 => println!("Number is between 1 and 50"),
        _ => println!("Number is greater than 50"),
    }
}

fn add(a: i32, b: i32) -> i32 {
    a + b
}`,

  javascript: `// JavaScript Example
console.log('Hello, World!');

// Variables
let number = 42;
let name = 'JavaScript';
console.log('Number:', number);
console.log('Language:', name);

// Array
const numbers = [1, 2, 3, 4, 5];
console.log('Array elements:');
numbers.forEach((num, i) => console.log(\`numbers[\${i}] = \${num}\`));

// Function
function add(a, b) {
  return a + b;
}
console.log('10 + 20 =', add(10, 20));`,

  web: `<!-- Web Example: HTML, CSS, JS -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Live Web Preview</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f9f9f9; margin: 0; padding: 2rem; }
    h1 { color: #0070f3; }
    .btn { background: #0070f3; color: #fff; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer; }
  </style>
</head>
<body>
  <h1>Hello, Web!</h1>
  <button class="btn" onclick="alert('Button clicked!')">Click Me</button>
  <script>
    // You can write JavaScript here
    console.log('Web preview loaded!');
  </script>
</body>
</html>`,
};
