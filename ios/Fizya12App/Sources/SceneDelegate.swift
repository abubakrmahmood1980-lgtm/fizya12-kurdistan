import UIKit

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let win = UIWindow(windowScene: windowScene)
        win.backgroundColor = UIColor(red: 8.0 / 255.0, green: 12.0 / 255.0, blue: 23.0 / 255.0, alpha: 1.0)
        win.rootViewController = MainViewController()
        self.window = win
        win.makeKeyAndVisible()
    }
}
