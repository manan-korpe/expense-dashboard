exports.matchLogin = (req, res, path) => {
    const cookieData = req?.cookies?.admin
    (cookieData)
    if (!cookieData) {
        res.redirect('/login')
    } else {
        res.render(path)
    }
}