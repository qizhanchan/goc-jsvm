#include <algorithm>
#include <functional>
#include <iostream>
#include <map>
#include <memory>
#include <numeric>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <variant>
#include <vector>
struct Guard { std::string n; ~Guard() { std::cout << "~" << n << " "; } };
struct Base { virtual ~Base() = default; virtual int f(int) const = 0; };
struct A : Base { int f(int x) const override {
#ifdef __cpp_exceptions
  if (x == 0) throw std::out_of_range("zero");
#endif
  return 100 / x; } };
#ifdef __cpp_exceptions
struct B : A { int f(int x) const override { Guard g{"B"}; try { return A::f(x - 1) + 1; } catch (const std::logic_error &e) { std::cout << "[" << e.what() << "] "; throw; } } };
static int deep(int n) { Guard g{std::to_string(n)}; if (n == 0) throw std::string("bottom"); return deep(n - 1) + 1; }
#endif
int main() {
#ifdef __cpp_exceptions
  std::vector<std::unique_ptr<Base>> v;
  v.push_back(std::make_unique<A>()); v.push_back(std::make_unique<B>());
  for (int i = 0; i < 4; i++) for (auto &p : v) try { std::cout << p->f(i) << " "; } catch (const std::exception &e) { std::cout << "caught " << e.what() << " "; }
  std::cout << "\n";
  try { deep(5); } catch (const std::string &s) { std::cout << s << "\n"; }
  try { std::vector<int> x(3); x.at(9); } catch (const std::out_of_range &) { std::cout << "at\n"; }
  try { try { throw 1; } catch (int i) { throw i + 0.5; } } catch (double d) { std::cout << d << "\n"; }
  int n = 0;
  for (int i = 0; i < 20000; i++) try { if (i % 3 == 0) throw i; n += 1; } catch (int k) { n += k & 7; }
  std::cout << n << "\n";
#endif
  std::vector<std::unique_ptr<Base>> bs; bs.push_back(std::make_unique<A>()); std::cout << bs[0]->f(7) << "\n";
  std::map<std::string, int> m; std::unordered_map<int, std::string> u;
  std::istringstream is("the quick brown fox jumps over the lazy dog the end"); std::string w;
  while (is >> w) m[w]++;
  for (auto &[k, c] : m) { std::cout << k << ":" << c << " "; u[c] += k; }
  std::cout << u[1].size() << "\n";
  std::vector<double> d(1000); std::iota(d.begin(), d.end(), 1.0);
  std::sort(d.begin(), d.end(), [](double a, double b) { return (long)a % 17 < (long)b % 17 || ((long)a % 17 == (long)b % 17 && a < b); });
  std::cout << d[0] << " " << d[500] << " " << std::accumulate(d.begin(), d.end(), 0.0, [](double a, double b) { return a * 0.5 + b; }) << "\n";
  std::variant<int, std::string> x = "str"; std::cout << std::visit([](auto &q) { std::ostringstream o; o << q; return o.str(); }, x) << "\n";
  std::function<long(long)> fact = [&](long k) { return k < 2 ? 1L : k * fact(k - 1); }; std::cout << fact(12) << std::endl;
}
